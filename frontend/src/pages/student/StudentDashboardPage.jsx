import { Link } from "react-router-dom";
import DashboardHero from "./DashboardHero.jsx";
import { useCallback, useState } from "react";
import { Badge, GRADE_TONE, StatCard } from "../../components/index.js";
import SemesterSelect from "./SemesterSelect.jsx";
import { formatAverage } from "./gradeSummary.js";
import { summarizeAttendance, UNKNOWN_ATTENDANCE_TERM } from "./attendanceSummary.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { loadAttendanceHistory, loadStudentGrades, loadStudentScope } from "./studentScope.js";

export default function StudentDashboardPage() {
  return <ScopedPage role="PHU_HUYNH">{(user) => <StudentDashboard user={user} />}</ScopedPage>;
}

function StudentDashboard({ user }) {
  const profile = useScopedResource(user, loadStudentScope);
  if (profile.status !== "ready") return <ScopeStatus {...profile} />;
  const { student, schoolYear } = profile;
  return (
    <div className="dashboard-page">
      <DashboardHero title="Trang chủ Học sinh / Phụ huynh" name={student.hoTen}
        summary={schoolYear?.tenNamhoc ?? student.tenNamhoc ?? "Chưa xác định năm học"}>
        <Link to="/student/grades" className="hero-btn-white">Xem bảng điểm</Link>
        <Link to="/student/attendance" className="hero-btn-glass">Lịch sử điểm danh</Link>
      </DashboardHero>
      <StudentSummary user={user} student={student} />
      <div className="card">
        <h2 className="card-title">Thông tin cá nhân</h2>
        <div className="grid-2">
          <div><strong>Ngày sinh:</strong> {student.ngaySinh || "—"}</div>
          <div><strong>Email:</strong> {student.email || "—"}</div>
          <div><strong>Phụ huynh:</strong> {student.tenPhuHuynh || "—"}</div>
          <div><strong>SĐT liên hệ:</strong> {student.sdtPhuHuynh || "—"}</div>
        </div>
      </div>
    </div>
  );
}

function StudentSummary({ user, student }) {
  const [semester, setSemester] = useState(1);
  const loadGrades = useCallback(() => loadStudentGrades(semester), [semester]);
  const grades = useScopedResource(user, loadGrades);
  const attendance = useScopedResource(user, loadAttendanceHistory);
  const latest = attendance.data?.[0];
  const summary = attendance.status === "ready" ? summarizeAttendance(latest?.rows ?? [], semester) : null;
  return (
    <>
      <SemesterSelect value={semester} onChange={setSemester} />
      <div className="grid-stats">
        <StatCard title="Lớp đang học" icon="layers" tone="blue" value={student.tenLop ?? "—"} subtitle={`Mã HS: #${student.id}`} />
        <StatCard title="Điểm trung bình học kỳ" icon="chart" tone="purple" value={formatAverage(grades.average)}
          subtitle={grades.status === "ready" && (
            <Badge tone={GRADE_TONE[grades.classification]}>{grades.classification}</Badge>
          )} />
        <StatCard title="Số buổi vắng" icon="calendar" tone="amber" value={summary?.absent ?? "—"}
          subtitle={summary?.status === "unknown-semester" ? UNKNOWN_ATTENDANCE_TERM : latest?.year?.tenNamhoc} />
      </div>
      {grades.status === "empty" && <p role="status">Học kỳ này chưa có bảng điểm.</p>}
      {!grades.rows && <ScopeStatus {...grades} />}
      {attendance.status !== "ready" && <ScopeStatus {...attendance} />}
    </>
  );
}
