import { useCallback, useRef, useState } from "react";
import { DataTable, InputField, SelectField, Toast } from "../../components/index.js";
import { attendanceService } from "../../services/attendanceService.js";
import { isCurrentSession, positiveId } from "../student/academicScope.js";
import { ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import TeacherAssignmentPage from "./TeacherAssignmentPage.jsx";
import { checkCurrentRoster, loadClassStudents, resolveAssignment, verifyWrite } from "./teacherScope.js";

const statuses = [
  { value: "CO_MAT", label: "Có mặt" },
  { value: "VANG_CO_PHEP", label: "Vắng có phép" },
  { value: "VANG_KHONG_PHEP", label: "Vắng không phép" },
];

export default function AttendancePage() {
  return (
    <TeacherAssignmentPage title="Điểm danh học sinh theo buổi">
      {(user, scope, assignment) => <AssignedAttendance {...{ user, scope, assignment }} />}
    </TeacherAssignmentPage>
  );
}

async function readSessionRows(query, students, assignment) {
  const records = await attendanceService.getSession(query);
  if (!Array.isArray(records)) throw new Error("Dữ liệu điểm danh không hợp lệ.");
  const saved = new Map(records.filter((row) =>
    Number(row.phancongId) === query.phancongId && row.ngay === query.ngay && row.buoiHoc === query.buoiHoc
  ).map((row) => [positiveId(row.hocsinhId), row]));
  return students.map((student) => ({
    ...query,
    id: saved.get(positiveId(student.id))?.id,
    hocsinhId: student.id,
    hoTen: student.hoTen,
    tenLop: assignment.tenLop,
    tenMon: assignment.tenMon,
    trangThai: saved.get(positiveId(student.id))?.trangThai ?? "CO_MAT",
  }));
}

function AssignedAttendance({ user, scope, assignment }) {
  const [ngay, setNgay] = useState("");
  const [buoiHoc, setBuoiHoc] = useState("SANG");
  return (
    <div className="card">
      <div className="toolbar">
        <InputField label="Ngày học" aria-label="Ngày học" type="date" value={ngay}
          onChange={(event) => setNgay(event.target.value)} />
        <SelectField label="Buổi học" aria-label="Buổi học" value={buoiHoc}
          options={[{ value: "SANG", label: "Sáng" }, { value: "CHIEU", label: "Chiều" }]}
          onChange={(event) => setBuoiHoc(event.target.value)} />
      </div>
      {ngay ? <AttendanceSession key={`${ngay}:${buoiHoc}`} {...{ user, scope, assignment, ngay, buoiHoc }} />
        : <p role="status">Chọn ngày học để xem danh sách điểm danh.</p>}
    </div>
  );
}

function AttendanceSession({ user, scope, assignment, ngay, buoiHoc }) {
  const query = { phancongId: assignment.id, ngay, buoiHoc };
  const load = useCallback(async () => {
    if (!resolveAssignment(scope, { phancongId: assignment.id })) return { status: "stale" };
    const students = await loadClassStudents(assignment.lopId);
    if (!resolveAssignment(scope, { phancongId: assignment.id })) return { status: "stale" };
    const rows = students.length ? await readSessionRows(query, students, assignment) : [];
    return { status: "ready", rows, students };
  }, [scope, assignment, ngay, buoiHoc]);
  const result = useScopedResource(user, load);
  if (result.status !== "ready") return <ScopeStatus {...result} />;
  return <AttendanceTable {...{ user, scope, assignment, result, query }} />;
}

function AttendanceTable({ user, scope, assignment, result, query }) {
  const [rows, setRows] = useState(result.rows);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const pending = useRef(false);

  async function handleSave() {
    if (!resolveAssignment(scope, query) || pending.current || !rows.length
      || rows.some((row) => !statuses.some(({ value }) => value === row.trangThai))) return;
    pending.current = true;
    setSaving(true);
    setToast(null);
    try {
      await checkCurrentRoster(user, assignment, rows);
      if (!isCurrentSession(user)) return;
      const current = await readSessionRows(query, result.students, assignment);
      if (!resolveAssignment(scope, query)) return;
      const payload = rows.map((row, index) => ({ ...row, id: current[index].id }));
      verifyWrite(await attendanceService.saveBatch(payload));
      if (!resolveAssignment(scope, query)) return;
      const saved = await readSessionRows(query, result.students, assignment);
      if (!isCurrentSession(user)) return;
      if (saved.some((row, index) => row.id == null || row.trangThai !== rows[index].trangThai)) {
        throw new Error("Dữ liệu đọc lại chưa khớp với buổi điểm danh đã gửi.");
      }
      setRows(saved);
      setToast({ message: "Đã lưu danh sách điểm danh buổi học.", type: "success" });
    } catch (error) {
      if (isCurrentSession(user)) setToast({ message: error.message, type: "danger" });
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      {toast && <Toast {...toast} />}
      <DataTable data={rows} emptyText="Lớp chưa có học sinh." columns={[
        { key: "hoTen", title: "Học sinh" },
        { key: "tenLop", title: "Lớp" },
        { key: "tenMon", title: "Môn học" },
        { key: "trangThai", title: "Trạng thái chuyên cần", render: (row) => (
          <SelectField aria-label={`Trạng thái · ${row.hoTen}`} value={row.trangThai}
            options={statuses} disabled={saving} onChange={(event) => {
              const trangThai = event.target.value;
              setToast(null);
              setRows((previous) => previous.map((item) =>
                item.hocsinhId === row.hocsinhId ? { ...item, trangThai } : item
              ));
            }} />
        ) },
      ]} />
      <button type="button" className="btn btn-primary" disabled={saving || !rows.length} onClick={handleSave}>
        {saving ? "Đang lưu…" : "Lưu điểm danh"}
      </button>
    </>
  );
}
