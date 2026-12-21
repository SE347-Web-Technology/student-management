import { useCallback, useState } from "react";
import { SelectField, StatCard } from "../../components/index.js";
import { classifyGrade } from "../../utils/gradeCalculator.js";
import { selectSemester } from "./academicScope.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { absentCount, loadAttendance, loadStudentGrades, loadStudentScope, semesterAverage } from "./studentScope.js";

export default function StudentDashboardPage() {
  return <ScopedPage role="PHU_HUYNH">{(user) => <StudentDashboard user={user} />}</ScopedPage>;
}

function StudentDashboard({ user }) {
  const profile = useScopedResource(user, loadStudentScope);
  if (profile.status !== "ready") return <ScopeStatus {...profile} />;
  const { student, schoolYear } = profile;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Trang chủ Học sinh / Phụ huynh</h1>
          <p className="page-subtitle">Xin chào {student.hoTen} · {schoolYear?.tenNamhoc ?? student.tenNamhoc ?? "Chưa xác định năm học"}</p>
        </div>
      </div>
      <StudentSummary user={user} student={student} />
      <div className="card">
        <h3>Thông tin cá nhân</h3>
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
  const attendance = useScopedResource(user, loadAttendance);
  const avg = grades.rows ? semesterAverage(grades.rows) : null;
  const termAttendance = attendance.status === "ready" ? selectSemester(attendance.data, semester) : null;
  return (
    <>
      <SelectField label="Học kỳ" aria-label="Học kỳ" value={semester}
        onChange={(event) => setSemester(Number(event.target.value))}
        options={[1, 2].map((value) => ({ value, label: `Học kỳ ${value}` }))} />
      <div className="grid-stats">
        <StatCard title="Lớp đang học" value={student.tenLop ?? "—"} subtitle={`Mã HS: #${student.id}`} />
        <StatCard title="Điểm trung bình học kỳ" value={avg ?? "—"}
          subtitle={grades.rows ? classifyGrade(avg) : undefined} />
        <StatCard title="Số buổi vắng" value={termAttendance?.rows ? absentCount(termAttendance.rows) : "—"}
          subtitle={termAttendance?.status === "unknown-semester" ? "Chưa có dữ liệu xác định học kỳ điểm danh" : undefined} />
      </div>
      {grades.status === "empty" && <p role="status">Học kỳ này chưa có bảng điểm.</p>}
      {!grades.rows && <ScopeStatus {...grades} />}
      {attendance.status !== "ready" && <ScopeStatus {...attendance} />}
    </>
  );
}
