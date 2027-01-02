import { calcSubjectAverage, classifyGrade } from "../../utils/gradeCalculator.js";

const scoreFormatter = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatAverage(value) {
  return value == null ? "—" : scoreFormatter.format(value);
}

export function subjectResult(row, threshold) {
  const average = calcSubjectAverage(row.thuongXuyen, row.giuaKy, row.cuoiKy);
  return {
    ...row,
    id: row.id ?? row.monhocId,
    diemTrungBinh: average,
    xepLoai: classifyGrade(average),
    dat: average === null ? null : average >= threshold,
  };
}

export function summarizeGrades(rows, threshold) {
  const subjects = rows.map((row) => subjectResult(row, threshold));
  const averages = subjects.map((row) => row.diemTrungBinh).filter(Number.isFinite);
  // ĐTB môn đã làm tròn một chữ số. Cộng theo đơn vị phần mười để giữ đúng mốc x,05.
  const totalTenths = averages.reduce((sum, score) => sum + Math.round(score * 10), 0);
  const average = averages.length
    ? Math.round(totalTenths / averages.length) / 10
    : null;
  return {
    rows: subjects,
    average,
    classification: rows.length ? classifyGrade(average) : "Chưa có bảng điểm",
  };
}
