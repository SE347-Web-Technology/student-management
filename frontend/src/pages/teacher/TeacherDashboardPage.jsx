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
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Trang chủ Giáo viên</h1>
          <p className="page-subtitle">Xin chào {user.fullName}</p>
        </div>
        {!!assignments.length && (
          <div className="toolbar">
            <Link to={`/teacher/grades?phancongId=${assignments[0].id}`} className="btn btn-primary">Nhập điểm môn học</Link>
            <Link to={`/teacher/attendance?phancongId=${assignments[0].id}`} className="btn btn-outline">Điểm danh buổi học</Link>
          </div>
        )}
      </div>

      <div className="grid-stats">
        <StatCard title="Số lớp phân công" value={new Set(assignments.map((row) => row.lopId)).size} />
        <StatCard title="Năm học" value={years.join(", ") || "—"} />
        <StatCard title="Học kỳ được phân công" value={semesters.join(", ") || "—"} />
      </div>

      <div className="card">
        <DataTable
          data={assignments}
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
