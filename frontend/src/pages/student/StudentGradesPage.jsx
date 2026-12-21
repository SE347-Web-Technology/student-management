// [SV3] Tra cứu bảng điểm cá nhân chuẩn Responsive Desktop & Mobile (P02, M03)
import { useCallback, useState } from "react";
import { DataTable, SelectField, StatCard } from "../../components/index.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { loadStudentGrades, semesterAverage } from "./studentScope.js";
import { classifyGrade } from "../../utils/gradeCalculator.js";

export default function StudentGradesPage() {
  return <ScopedPage role="PHU_HUYNH">{(user) => <StudentGrades user={user} />}</ScopedPage>;
}

function StudentGrades({ user }) {
  const [hocky, setHocky] = useState(1);
  const load = useCallback(() => loadStudentGrades(hocky), [hocky]);
  const result = useScopedResource(user, load);
  const avgHk = result.rows ? semesterAverage(result.rows) : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tra cứu kết quả học tập (P02, M03)</h1>
          <p className="page-subtitle">Bảng điểm chi tiết theo môn học và xếp loại học kỳ</p>
        </div>
        <SelectField
          label="Học kỳ"
          aria-label="Học kỳ"
          value={hocky}
          onChange={(event) => setHocky(Number(event.target.value))}
          options={[1, 2].map((value) => ({ value, label: `Học kỳ ${value}` }))}
        />
      </div>

      {!result.rows ? <ScopeStatus {...result} /> : (
        <>
          <div className="grid-stats">
            <StatCard title="Điểm trung bình học kỳ" value={avgHk ?? "—"} subtitle={`Học kỳ ${hocky}`} />
            <StatCard title="Xếp loại học lực" value={classifyGrade(avgHk)} subtitle="Tính trên các môn đã có điểm" />
          </div>

          <div className="card">
            <DataTable
              data={result.rows}
              emptyText="Học kỳ này chưa có bảng điểm."
              columns={[
                { key: "tenMon", title: "Môn học" },
                { key: "thuongXuyen", title: "Thường xuyên", render: (r) => (r.thuongXuyen || []).join(", ") },
                { key: "giuaKy", title: "Giữa kỳ" },
                { key: "cuoiKy", title: "Cuối kỳ" },
                { key: "diemTrungBinh", title: "ĐTB môn" },
                {
                  key: "xepLoai",
                  title: "Xếp loại",
                  render: (r) => (
                    <span className={`badge ${r.diemTrungBinh === null ? "" : r.dat ? "badge-success" : "badge-danger"}`}>
                      {r.xepLoai}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}
