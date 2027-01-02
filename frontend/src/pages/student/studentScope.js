import { attendanceService } from "../../services/attendanceService.js";
import { disciplineService } from "../../services/disciplineService.js";
import { catalogService } from "../../services/catalogService.js";
import { isValidScore } from "../../utils/validators.js";
import { normalizeAttendance } from "./attendanceSummary.js";
import { summarizeGrades } from "./gradeSummary.js";
import { gradeService } from "../../services/gradeService.js";
import { studentService } from "../../services/studentService.js";
import {
  isCurrentSession,
  isSchoolDate,
  loadForSession,
  positiveId,
  readSession,
  schoolYearForClass,
  selectSemester,
  semesterNumber,
} from "./academicScope.js";

// P02–P04 dùng trực tiếp hàm này, không cần tải lại hồ sơ hoặc nhận ID từ trang.
export function loadStudentData(load) {
  return loadForSession(readSession("PHU_HUYNH"), load);
}

// P01 chỉ ghép danh mục được phép. getClasses hiện không lọc được theo lopId.
export async function loadStudentScope({ classes = [], years = [] } = {}) {
  const result = await loadStudentData((hocsinhId) => studentService.getById(hocsinhId));
  if (result.status !== "ready") return result;
  const { user, data: student } = result;
  if (student === null) return { status: "not-found" };
  if (positiveId(student?.id) !== user.linkedId) {
    throw new Error("Hồ sơ trả về không khớp với học sinh được liên kết.");
  }
  const schoolYear = schoolYearForClass(student.lopId, classes, years);
  return { status: "ready", user, student, schoolYear };
}

// isValidScore kiểm tra khoảng điểm sau khi ép kiểu. Chặn dữ liệu không phải số trước bước đó.
function validGradeComponent(score) {
  if (score == null || score === "") return true;
  if (typeof score === "string") {
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(score)) return false;
  } else if (typeof score !== "number") return false;
  return isValidScore(score);
}

// P01/P02 chỉ truy vấn khi biết kỳ, tránh mặc định kỳ 1 của gradeService.
export async function loadStudentGrades(semester) {
  const hocky = semesterNumber(semester);
  const result = await loadStudentData((id) => hocky ? gradeService.getByStudent(id, hocky) : []);
  if (result.status !== "ready") return result;
  const { user, data } = result;
  if (!Array.isArray(data) || data.some((row) => positiveId(row?.hocsinhId) !== user.linkedId)) {
    throw new Error("Bảng điểm không hợp lệ cho học sinh được liên kết.");
  }
  const term = selectSemester(data, hocky);
  if (!term.rows) return { user, ...term };
  if (!term.rows.length) return { user, ...term, ...summarizeGrades([]) };
  const subjects = new Set();
  for (const row of term.rows) {
    const subjectId = positiveId(row.monhocId);
    if (!subjectId || subjects.has(subjectId)) throw new Error("Bảng điểm thiếu hoặc trùng mã môn học.");
    subjects.add(subjectId);
    const tx = row.thuongXuyen ?? [];
    if (!Array.isArray(tx) || ![...tx, row.giuaKy, row.cuoiKy].every(validGradeComponent)) {
      throw new Error("Điểm thành phần không hợp lệ.");
    }
  }
  const rules = await catalogService.getRules();
  if (!isCurrentSession(user)) return { status: "stale" };
  if (!Number.isFinite(rules?.diemDatMon)) throw new Error("Chưa có ngưỡng đạt hợp lệ.");
  return { user, ...term, ...summarizeGrades(term.rows, rules.diemDatMon) };
}

export function studentRows(rows, id) {
  if (!Array.isArray(rows) || rows.some((row) => positiveId(row?.hocsinhId) !== id)) {
    throw new Error("Dữ liệu trả về không khớp với học sinh được liên kết.");
  }
  return rows;
}

export function sameDisciplineRecord(row, expected) {
  return positiveId(row.hocsinhId) === positiveId(expected.hocsinhId) &&
    row.loai === expected.loai && row.noiDung === expected.noiDung &&
    (row.hinhThuc ?? "") === (expected.hinhThuc ?? "") && row.ngayGhinhan === expected.ngayGhinhan;
}

export async function loadDisciplineRows(studentId) {
  const hocsinhId = positiveId(studentId);
  if (!hocsinhId) throw new Error("Mã học sinh không hợp lệ.");
  const groups = await Promise.all(["KHEN_THUONG", "KY_LUAT"].map(async (loai) => {
    const result = await disciplineService.getAll({ hocsinhId, loai });
    if (result?.success === false) throw new Error(result.message || "Không tải được ghi nhận.");
    const rows = studentRows(result?.success === true ? result.data : result, hocsinhId);
    for (const row of rows) {
      if (row.loai !== loai || !positiveId(row.id) || !isSchoolDate(row.ngayGhinhan) ||
          typeof row.noiDung !== "string" || !row.noiDung.trim() ||
          (row.hinhThuc != null && typeof row.hinhThuc !== "string")) {
        throw new Error("Dữ liệu ghi nhận trả về không hợp lệ.");
      }
    }
    return rows;
  }));

  const records = new Map();
  for (const row of groups.flat()) {
    const id = positiveId(row.id);
    if (records.has(id) && !sameDisciplineRecord(records.get(id), row)) {
      throw new Error("Lịch sử có các ghi nhận mâu thuẫn cùng mã.");
    }
    records.set(id, row);
  }
  return [...records.values()].sort((a, b) => b.ngayGhinhan.localeCompare(a.ngayGhinhan));
}

export function loadAttendanceHistory() {
  return loadStudentData(async (id) => {
    const [history, years] = await Promise.all([
      attendanceService.getByStudent(id),
      catalogService.getYears().catch(() => []),
    ]);
    const rows = studentRows(history, id);
    const calendar = Array.isArray(years) ? years.filter((year) =>
      positiveId(year?.id) && typeof year.tenNamhoc === "string" && year.tenNamhoc.trim() && isSchoolDate(year.ngayBatdau) &&
      isSchoolDate(year.ngayKetthuc) && year.ngayKetthuc >= year.ngayBatdau &&
      new Date(year.ngayKetthuc) - new Date(year.ngayBatdau) <= 366 * 86400000
    ) : [];
    const groups = new Map();
    for (const row of rows) {
      if (!isSchoolDate(row.ngay)) throw new Error("Ngày điểm danh không hợp lệ.");
      const matches = calendar.filter((year) => year.ngayBatdau <= row.ngay && row.ngay <= year.ngayKetthuc);
      const year = matches.length === 1 ? matches[0] : null;
      const key = String(year?.id ?? "unknown-" + row.ngay.slice(0, 4));
      if (!groups.has(key)) groups.set(key, { key, year, rows: [] });
      groups.get(key).rows.push(row);
    }
    // Chỉ suy ra học kỳ từ phân công trong cùng năm học.
    for (const group of groups.values()) {
      group.rows = normalizeAttendance(group.rows)
        .sort((a, b) => b.ngay.localeCompare(a.ngay) || b.buoiHoc.localeCompare(a.buoiHoc));
    }
    return [...groups.values()].sort((a, b) => b.rows[0].ngay.localeCompare(a.rows[0].ngay));
  });
}
