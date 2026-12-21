import { catalogService } from "../../services/catalogService.js";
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

// T01 cần năm theo từng lớp. Các trang nhập liệu chỉ cần khóa phân công.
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
    }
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
