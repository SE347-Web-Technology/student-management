// [SV3] Xem thông tin Kỷ luật – Khen thưởng cá nhân (P04)
import DisciplineHistory from "./DisciplineHistory.jsx";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { loadDisciplineRows, loadStudentData } from "./studentScope.js";

const loadDiscipline = () => loadStudentData(loadDisciplineRows);

export default function StudentDisciplinePage() {
  return <ScopedPage role="PHU_HUYNH">{(user) => <StudentDiscipline user={user} />}</ScopedPage>;
}

function StudentDiscipline({ user }) {
  const result = useScopedResource(user, loadDiscipline);
  if (result.status !== "ready") return <ScopeStatus {...result} />;
  const items = result.data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kỷ luật – Khen thưởng cá nhân</h1>
          <p className="page-subtitle">Xem nội dung, hình thức và ngày ghi nhận của từng quyết định.</p>
        </div>
      </div>
      <div className="card">
        <h2 className="card-title">Lịch sử ghi nhận</h2>
        <DisciplineHistory items={items} />
      </div>
    </div>
  );
}
