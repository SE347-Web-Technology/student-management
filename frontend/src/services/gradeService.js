import { USE_MOCK, requestApi } from "./apiClient.js";
import { mockStore } from "../mocks/mockDb.js";
import { calcSubjectAverage, classifyGrade } from "../utils/gradeCalculator.js";

export const gradeService = {
  async getGrades({ lopId = "", monhocId = "", hocky = 1 } = {}) {
    if (USE_MOCK) {
      return mockStore.grades.filter(
        (g) =>
          (!lopId || String(g.lopId) === String(lopId)) &&
          (!monhocId || String(g.monhocId) === String(monhocId)) &&
          String(g.hocky) === String(hocky)
      );
    }
    const params = new URLSearchParams({ lopId, monhocId, hocky });
    return requestApi(`/grades?${params.toString()}`);
  },

  async getByStudent(hocsinhId, hocky = 1) {
    if (USE_MOCK) {
      return mockStore.grades.filter(
        (g) => Number(g.hocsinhId) === Number(hocsinhId) && Number(g.hocky) === Number(hocky)
      );
    }
    return requestApi(`/grades/student/${hocsinhId}?hocky=${hocky}`);
  },

  async saveBatch(rows) {
    if (USE_MOCK) {
      const passThreshold = mockStore.rules.diemDatMon ?? 5.0;
      const grades = [...mockStore.grades];
      const saved = rows.map((row) => {
        const student = mockStore.students.find((s) => Number(s.id) === Number(row.hocsinhId));
        const assignment = mockStore.assignments.find((a) =>
          Number(a.id) === Number(row.phancongId) && Number(a.lopId) === Number(row.lopId) &&
          Number(a.monhocId) === Number(row.monhocId) && Number(a.hocky) === Number(row.hocky)
        );
        if (!assignment || !student || Number(student.lopId) !== Number(row.lopId)) {
          throw new Error("Học sinh hoặc phân công không khớp với bảng điểm.");
        }
        const index = grades.findIndex((g) =>
          Number(g.hocsinhId) === Number(row.hocsinhId) && Number(g.lopId) === Number(row.lopId) &&
          Number(g.monhocId) === Number(row.monhocId) && Number(g.hocky) === Number(row.hocky)
        );
        const avg = calcSubjectAverage(row.thuongXuyen, row.giuaKy, row.cuoiKy);
        const grade = {
          ...grades[index],
          ...row,
          hoTen: student.hoTen,
          tenLop: assignment.tenLop,
          tenMon: assignment.tenMon,
          diemTrungBinh: avg,
          xepLoai: classifyGrade(avg),
          dat: avg !== null && avg >= passThreshold,
        };
        if (index < 0) grades.push(grade);
        else grades[index] = grade;
        return grade;
      });
      // Chỉ cập nhật kho mock sau khi toàn bộ bảng hợp lệ.
      mockStore.grades = grades;
      return saved;
    }
    return requestApi("/grades/batch", { method: "PUT", body: JSON.stringify(rows) });
  },

  async getSubjectReport({ monhocId = "", hocky = 1 } = {}) {
    if (USE_MOCK) {
      const list = await this.getGrades({ monhocId, hocky });
      const byClass = {};
      list.forEach((item) => {
        if (!byClass[item.tenLop]) {
          byClass[item.tenLop] = { tenLop: item.tenLop, siSo: 0, soDat: 0 };
        }
        byClass[item.tenLop].siSo += 1;
        if (item.dat) byClass[item.tenLop].soDat += 1;
      });
      return Object.values(byClass).map((row) => ({
        ...row,
        tyLeDat: row.siSo ? `${Math.round((row.soDat / row.siSo) * 100)}%` : "0%",
      }));
    }
    return requestApi(`/reports/subject?monhocId=${monhocId}&hocky=${hocky}`);
  },

  async getSemesterReport({ hocky = 1 } = {}) {
    if (USE_MOCK) {
      const list = await this.getGrades({ hocky });
      const studentMap = {};
      list.forEach((g) => {
        if (!studentMap[g.hocsinhId]) {
          studentMap[g.hocsinhId] = { hoTen: g.hoTen, tenLop: g.tenLop, scores: [] };
        }
        if (g.diemTrungBinh !== null) studentMap[g.hocsinhId].scores.push(g.diemTrungBinh);
      });
      return Object.entries(studentMap).map(([id, info]) => {
        const avg = info.scores.length
          ? Number((info.scores.reduce((a, b) => a + b, 0) / info.scores.length).toFixed(1))
          : null;
        return {
          id,
          hoTen: info.hoTen,
          tenLop: info.tenLop,
          diemTbHk: avg ?? "Chưa đủ điểm",
          xepLoai: classifyGrade(avg),
        };
      });
    }
    return requestApi(`/reports/semester?hocky=${hocky}`);
  },
};
