// [SV3] Xem thông tin Kỷ luật – Khen thưởng cá nhân (P04)
import { DataTable } from "../../components/index.js";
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
          <h1 className="page-title">Kỷ luật – Khen thưởng cá nhân (P04)</h1>
          <p className="page-subtitle">Thông tin ghi nhận thành tích và rèn luyện trong năm học</p>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={items}
          emptyText="Chưa có ghi nhận"
          columns={[
            {
              key: "loai",
              title: "Loại",
              render: (r) => (
                <span className={`badge ${r.loai === "KHEN_THUONG" ? "badge-success" : "badge-warning"}`}>
                  {r.loai === "KHEN_THUONG" ? "Khen thưởng" : "Kỷ luật"}
                </span>
              ),
            },
            { key: "noiDung", title: "Nội dung" },
            { key: "hinhThuc", title: "Hình thức" },
            { key: "ngayGhinhan", title: "Ngày ghi nhận" },
          ]}
        />
      </div>
    </div>
  );
}
