import DashboardHero from "../student/DashboardHero.jsx";
import { Link } from "react-router-dom";
import { DataTable, StatCard } from "../../components/index.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import { assignmentLabel, loadTeacherScope } from "./teacherScope.js";

const loadDashboard = () => loadTeacherScope({ includeYears: true });

export default function TeacherDashboardPage() {
  return <ScopedPage role="GIAO_VIEN">{(user) => <TeacherDashboard user={user} />}</ScopedPage>;
}

function TeacherDashboard({ user }) {
  const scope = useScopedResource(user, loadDashboard);
  if (scope.status !== "ready") return <ScopeStatus {...scope} />;

  const { assignments } = scope;
  const years = [...new Set(assignments.map((row) => row.schoolYear?.tenNamhoc).filter(Boolean))];
  const semesters = [...new Set(assignments.map((row) => row.hocky))].sort();
  return (
    <div className="dashboard-page">
      <DashboardHero title="Trang chủ Giáo viên" name={user.fullName}
        summary="Theo dõi phân công giảng dạy và chọn lớp để nhập điểm hoặc điểm danh.">
        {!!assignments.length && <>
          <Link to={`/teacher/grades?phancongId=${assignments[0].id}`} className="hero-btn-white">Nhập điểm môn học</Link>
          <Link to={`/teacher/attendance?phancongId=${assignments[0].id}`} className="hero-btn-glass">Điểm danh buổi học</Link>
        </>}
      </DashboardHero>
      <div className="grid-stats">
        <StatCard title="Số lớp phân công" icon="layers" tone="blue" value={new Set(assignments.map((row) => row.lopId)).size} />
        <StatCard title="Năm học" icon="calendar" tone="green" value={years.join(", ") || "—"} />
        <StatCard title="Học kỳ được phân công" icon="book" tone="purple" value={semesters.join(", ") || "—"} />
      </div>

      <div className="card sv3-assignments">
        <h2 className="card-title">Phân công giảng dạy</h2>
        <DataTable
          data={assignments}
          rowKey={(row) => row.id}
          emptyText="Bạn chưa được phân công lớp nào."
          columns={[
            { key: "tenLop", title: "Lớp" },
            { key: "tenMon", title: "Môn học" },
            { key: "hocky", title: "Học kỳ", render: (row) => `Học kỳ ${row.hocky}` },
            { key: "year", title: "Năm học", render: (row) => row.schoolYear?.tenNamhoc ?? "—" },
            { key: "actions", title: "Thao tác", render: (row) => (
              <div className="toolbar">
                <Link aria-label={`Nhập điểm ${assignmentLabel(row)}`} to={`/teacher/grades?phancongId=${row.id}`}>Nhập điểm</Link>
                <Link aria-label={`Điểm danh ${assignmentLabel(row)}`} to={`/teacher/attendance?phancongId=${row.id}`}>Điểm danh</Link>
              </div>
            ) },
          ]}
        />
      </div>
    </div>
  );
}
