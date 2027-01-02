import { catalogService } from "../../services/catalogService.js";
import { studentService } from "../../services/studentService.js";
import {
  isCurrentSession,
  loadForSession,
  positiveId,
  readSession,
  schoolYearForClass,
  semesterNumber,
} from "../student/academicScope.js";

function teacherAssignments(rows, giaovienId) {
  if (!Array.isArray(rows) || rows.some((row) => !positiveId(row?.giaovienId))) {
    throw new Error("Dữ liệu phân công không hợp lệ.");
  }
  return rows
    .filter((row) => positiveId(row.giaovienId) === giaovienId)
    .map((row) => {
      const id = positiveId(row.id);
      const lopId = positiveId(row.lopId);
      const monhocId = positiveId(row.monhocId);
      const hocky = semesterNumber(row.hocky);
      if (!id || !lopId || !monhocId || !hocky) {
        throw new Error("Phân công thiếu mã, lớp, môn hoặc học kỳ hợp lệ.");
      }
      return { ...row, id, phancongId: id, giaovienId, lopId, monhocId, hocky };
    });
}

export function localToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// Dùng cùng thứ tự cho lối tắt trang chủ và bộ lọc của giáo viên.
export function loadTeachingAssignments() {
  return loadTeacherScope({ includeYears: true });
}

export async function loadTeacherScope({ includeYears = false } = {}) {
  const session = readSession("GIAO_VIEN");
  const result = await loadForSession(session, (giaovienId) =>
    catalogService.getAssignments({ giaovienId })
  );
  if (result.status !== "ready") return result;
  const { user, data } = result;
  const assignments = teacherAssignments(data, user.linkedId);
  if (includeYears && assignments.length) {
    const catalog = await loadForSession(session, () =>
      Promise.all([catalogService.getClasses(), catalogService.getYears()])
    );
    if (catalog.status !== "ready") return catalog;
    const [classes, years] = catalog.data;
    if (!Array.isArray(classes) || !Array.isArray(years)) {
      throw new Error("Danh mục lớp hoặc năm học không hợp lệ.");
    }
    for (const row of assignments) {
      row.schoolYear = schoolYearForClass(row.lopId, classes, years);
      row.namhocId = positiveId(row.schoolYear?.id);
    }
    const today = localToday();
    const current = (row) => row.schoolYear?.ngayBatdau <= today && today <= row.schoolYear?.ngayKetthuc;
    assignments.sort((a, b) => Number(current(b)) - Number(current(a)));
  }
  return { status: "ready", user, assignments };
}

// T04 chọn bằng ID. T02/T03 phải khớp cả lớp, môn và kỳ trên cùng một dòng.
export function resolveAssignment(scope, selection) {
  if (scope?.status !== "ready" || scope.user?.role !== "GIAO_VIEN" || !selection) return null;
  if (!isCurrentSession(scope.user)) return null;
  const { phancongId, lopId, monhocId, hocky } = selection;
  const hasFilters = lopId !== undefined || monhocId !== undefined || hocky !== undefined;
  if (!hasFilters && phancongId === undefined) return null;
  const matches = scope.assignments.filter((row) => {
    if (row.giaovienId !== scope.user.linkedId) return false;
    if (phancongId !== undefined && row.id !== positiveId(phancongId)) return false;
    if (!hasFilters) return true;
    return row.lopId === positiveId(lopId) &&
      row.monhocId === positiveId(monhocId) &&
      row.hocky === semesterNumber(hocky);
  });
  return matches.length === 1 ? matches[0] : null;
}

export function assignmentLabel(row) {
  return `${row.tenLop} · ${row.tenMon} · Học kỳ ${row.hocky}`;
}

export async function loadClassStudents(lopId) {
  if (!positiveId(lopId)) throw new Error("Lớp không hợp lệ.");
  const students = await studentService.getAll({ lopId });
  if (!Array.isArray(students)) throw new Error("Danh sách học sinh không hợp lệ.");
  const roster = students.filter((row) => positiveId(row?.lopId) === lopId);
  const ids = new Set(roster.map((row) => positiveId(row.id)));
  if (ids.has(null) || ids.size !== roster.length) {
    throw new Error("Danh sách lớp có mã học sinh thiếu hoặc trùng.");
  }
  return roster;
}

// Quyền và sĩ số có thể thay đổi sau khi mở trang.
export async function checkCurrentRoster(user, assignment, rows) {
  const scope = await loadTeachingAssignments();
  const active = resolveAssignment(scope, assignment);
  if (!isCurrentSession(user) || !active || active.namhocId !== assignment.namhocId) {
    throw new Error("Phân công đã thay đổi. Vui lòng tải lại trang.");
  }
  const roster = await loadClassStudents(assignment.lopId);
  const ids = new Set(roster.map((student) => positiveId(student.id)));
  if (ids.size !== rows.length || rows.some((row) => !ids.has(positiveId(row.hocsinhId)))) {
    throw new Error("Danh sách lớp đã thay đổi. Vui lòng tải lại trang.");
  }
}

export function verifyWrite(result) {
  if (result?.success === false) throw new Error(result.message || "Không lưu được dữ liệu.");
}
