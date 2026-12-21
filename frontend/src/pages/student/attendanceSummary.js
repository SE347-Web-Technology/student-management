import { positiveId, selectSemester, semesterNumber } from "./academicScope.js";

export const UNKNOWN_ATTENDANCE_TERM = "Chưa xác định được học kỳ điểm danh";

function isSchoolDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function summarizeAttendance(history, semester) {
  const assignments = new Map();
  const records = new Map();
  for (const row of history) {
    const assignment = positiveId(row.phancongId);
    if (!assignment || !isSchoolDate(row.ngay) || !["SANG", "CHIEU"].includes(row.buoiHoc)) {
      throw new Error("Thông tin buổi điểm danh không hợp lệ.");
    }

    if (!["CO_MAT", "VANG_CO_PHEP", "VANG_KHONG_PHEP"].includes(row.trangThai)) {
      throw new Error("Trạng thái điểm danh không hợp lệ.");
    }

    // Chỉ dùng kỳ từ lịch sử của học sinh hiện tại, qua cùng mã phân công.
    const term = semesterNumber(row.hocky);
    if (term) {
      const previous = assignments.get(assignment);
      assignments.set(assignment, previous === undefined || previous === term ? term : null);
    }
    const key = `${assignment}:${row.ngay}:${row.buoiHoc}`;
    const previous = records.get(key);
    if (previous && previous.trangThai !== row.trangThai) {
      throw new Error("Lịch sử điểm danh có trạng thái mâu thuẫn cho cùng một buổi.");
    }
    records.set(key, previous ?? row);
  }

  const rows = [...records.values()].map((row) => ({
    ...row,
    hocky: assignments.get(positiveId(row.phancongId)),
  }));
  const term = selectSemester(rows, semester);
  if (!term.rows) return { ...term, rows, present: null, absent: null };

  let present = 0;
  let absent = 0;
  for (const { trangThai } of term.rows) {
    if (trangThai === "CO_MAT") present++;
    if (trangThai === "VANG_CO_PHEP" || trangThai === "VANG_KHONG_PHEP") absent++;
  }
  return { ...term, present, absent };
}
