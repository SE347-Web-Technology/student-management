import { useCallback, useState } from "react";
import { DataTable, GRADE_TONE, StatCard } from "../../components/index.js";
import SemesterSelect from "./SemesterSelect.jsx";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { loadStudentGrades } from "./studentScope.js";
import { formatAverage } from "./gradeSummary.js";
import { SubjectClassification, useGradeCards } from "./GradePresentation.jsx";

function displayScore(score) {
  return score == null || score === "" ? "—" : score;
}

const scoreColumns = [
  { key: "thuongXuyen", title: "Thường xuyên", render: (row) => row.thuongXuyen?.map(displayScore).join(", ") || "—" },
  { key: "giuaKy", title: "Giữa kỳ", render: (row) => displayScore(row.giuaKy) },
  { key: "cuoiKy", title: "Cuối kỳ", render: (row) => displayScore(row.cuoiKy) },
  { key: "diemTrungBinh", title: "ĐTB môn", render: (row) => formatAverage(row.diemTrungBinh) },
  { key: "xepLoai", title: "Xếp loại", render: (row) => <SubjectClassification row={row} /> },
];

export default function StudentGradesPage() {
  return (
    <div className="sv3-grades-page">
      <ScopedPage role="PHU_HUYNH">{(user) => <StudentGrades user={user} />}</ScopedPage>
    </div>
  );
}

function StudentGrades({ user }) {
  const [hocky, setHocky] = useState(1);
  const load = useCallback(() => loadStudentGrades(hocky), [hocky]);
  const result = useScopedResource(user, load);
  const showCards = useGradeCards();

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tra cứu kết quả học tập</h1>
          <p className="page-subtitle">Xem điểm thành phần, điểm trung bình và xếp loại từng môn.</p>
        </div>
        <SemesterSelect value={hocky} onChange={setHocky} />
      </div>
      {result.status === "empty" ? <p role="status">Học kỳ này chưa có bảng điểm.</p>
        : result.status !== "ready" ? <ScopeStatus {...result} /> : (
          <>
            <div className="grid-stats">
              <StatCard title="Điểm trung bình học kỳ" icon="chart" tone="purple"
                value={formatAverage(result.average)} subtitle={`Học kỳ ${hocky}`} />
              <StatCard title="Xếp loại học lực" icon="award" tone={GRADE_TONE[result.classification]}
                value={result.classification} />
            </div>
            {showCards ? (
              <div className="sv3-grade-cards">
                {result.rows.map((row) => (
                  <article className="card" key={row.monhocId}>
                    <h2>{row.tenMon}</h2>
                    <dl className="sv3-grade-fields">
                      {scoreColumns.map(({ key, title, render }) => (
                        <div key={key}><dt>{title}</dt><dd>{render(row)}</dd></div>
                      ))}
                    </dl>
                  </article>
                ))}
              </div>
            ) : (
              <div className="card sv3-grade-table">
                <DataTable data={result.rows} rowKey={(row) => row.monhocId}
                  columns={[{ key: "tenMon", title: "Môn học" }, ...scoreColumns]} />
              </div>
            )}
          </>
        )}
    </>
  );
}
