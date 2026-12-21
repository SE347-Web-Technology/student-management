import { attendanceService } from "../../services/attendanceService.js";
import { disciplineService } from "../../services/disciplineService.js";
import { catalogService } from "../../services/catalogService.js";
import { isValidScore } from "../../utils/validators.js";
import { summarizeGrades } from "./gradeSummary.js";
import { gradeService } from "../../services/gradeService.js";
import { studentService } from "../../services/studentService.js";
import {
  isCurrentSession,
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
    if (!Array.isArray(tx) || [...tx, row.giuaKy, row.cuoiKy].some((score) =>
      score != null && score !== "" && !isValidScore(score)
    )) {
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

export function absentCount(rows) {
  return rows.filter(({ trangThai }) =>
    trangThai === "VANG_CO_PHEP" || trangThai === "VANG_KHONG_PHEP"
  ).length;
}

export function loadAttendance() {
  return loadStudentData(async (id) => studentRows(await attendanceService.getByStudent(id), id));
}

export async function loadDisciplineRows(hocsinhId) {
  const groups = await Promise.all(["KHEN_THUONG", "KY_LUAT"].map(async (loai) => {
    const rows = studentRows(await disciplineService.getAll({ hocsinhId, loai }), hocsinhId);
    if (rows.some((row) => row.loai !== loai)) throw new Error("Loại ghi nhận trả về không hợp lệ.");
    return rows;
  }));
  return [...new Map(groups.flat().map((row) => [row.id, row])).values()]
    .sort((a, b) => b.ngayGhinhan.localeCompare(a.ngayGhinhan));
}
