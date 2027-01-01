import { useCallback, useRef, useState } from "react";
import { DataTable, InputField, SelectField, Toast } from "../../components/index.js";
import { USE_MOCK } from "../../services/apiClient.js";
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

function statusLabel(row) {
  return statuses.find(({ value }) => value === row.trangThai)?.label;
}

function sessionLabel(saved, draft) {
  if (saved.some((row, index) => row.trangThai !== draft[index].trangThai)) return "Có thay đổi chưa lưu";
  if (saved.every((row) => row.id != null && statusLabel(row))) return "Buổi đã lưu";
  if (saved.some((row) => row.id != null)) return "Buổi chưa lưu đủ danh sách";
  return "Buổi chưa lưu";
}

export default function AttendancePage() {
  const [busy, setBusy] = useState(false);
  return (
    <TeacherAssignmentPage title="Điểm danh học sinh theo buổi" disabled={busy}>
      {(user, scope, assignment) => <AssignedAttendance {...{ user, scope, assignment, busy, setBusy }} />}
    </TeacherAssignmentPage>
  );
}

async function readSessionRows(query, students, assignment) {
  const records = await attendanceService.getSession(query);
  if (!Array.isArray(records)) throw new Error("Dữ liệu điểm danh không hợp lệ.");
  const saved = new Map();
  const recordIds = new Set();
  for (const row of records) {
    const studentId = positiveId(row?.hocsinhId);
    // Mock tạo ID mới bằng Date.now() + Math.random(), có thể có phần thập phân.
    const recordId = USE_MOCK && Number.isFinite(row?.id) ? row.id : positiveId(row?.id);
    if (!studentId || !recordId || recordId < 0 || recordIds.has(recordId)) {
      throw new Error("Buổi điểm danh có mã bản ghi không hợp lệ hoặc bị trùng.");
    }
    if (!statusLabel(row)) throw new Error("Trạng thái điểm danh không hợp lệ.");
    recordIds.add(recordId);
    if (positiveId(row.phancongId) !== query.phancongId || row.ngay !== query.ngay
      || row.buoiHoc !== query.buoiHoc || saved.has(studentId)) {
      throw new Error("Dữ liệu buổi điểm danh thiếu thông tin hoặc trùng học sinh.");
    }
    saved.set(studentId, row);
  }

  return students.map((student) => {
    const record = saved.get(positiveId(student.id));
    return {
      id: record?.id,
      hocsinhId: student.id,
      hoTen: student.hoTen,
      tenLop: assignment.tenLop,
      tenMon: assignment.tenMon,
      trangThai: record?.trangThai ?? "",
    };
  });
}

function AssignedAttendance({ user, scope, assignment, busy, setBusy }) {
  const [ngay, setNgay] = useState("");
  const [buoiHoc, setBuoiHoc] = useState("SANG");
  return (
    <div className="card">
      <div className="toolbar">
        <InputField label="Ngày học" aria-label="Ngày học" type="date" value={ngay} disabled={busy}
          onChange={(event) => setNgay(event.target.value)} />
        <SelectField label="Buổi học" aria-label="Buổi học" value={buoiHoc} disabled={busy}
          options={[{ value: "SANG", label: "Sáng" }, { value: "CHIEU", label: "Chiều" }]}
          onChange={(event) => setBuoiHoc(event.target.value)} />
      </div>
      {ngay ? <AttendanceSession key={`${ngay}:${buoiHoc}`} {...{ user, scope, assignment, ngay, buoiHoc, setBusy }} />
        : <p role="status">Chọn ngày học để xem danh sách điểm danh.</p>}
    </div>
  );
}

function AttendanceSession({ user, scope, assignment, ngay, buoiHoc, setBusy }) {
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
  return <AttendanceTable {...{ user, scope, assignment, result, query, setBusy }} />;
}

function AttendanceTable({ user, scope, assignment, result, query, setBusy }) {
  const [rows, setRows] = useState(result.rows);
  const [savedRows, setSavedRows] = useState(result.rows);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const pending = useRef(false);

  async function runSave(reload = false) {
    if (!resolveAssignment(scope, query) || pending.current || !rows.length) return;
    if (!reload && rows.some((row) => !statusLabel(row))) {
      setShowErrors(true);
      setToast({ message: "Chọn trạng thái cho tất cả học sinh trước khi lưu.", type: "danger" });
      return;
    }
    pending.current = true;
    setBusy(true);
    setSaving(true);
    setToast(null);
    let verifying = reload;
    try {
      await checkCurrentRoster(user, assignment, rows);
      if (!resolveAssignment(scope, query)) return;
      if (!reload) {
        const current = await readSessionRows(query, result.students, assignment);
        if (!resolveAssignment(scope, query)) return;
        const changed = current.some((row, index) => row.trangThai !== savedRows[index].trangThai
          || row.id !== savedRows[index].id);
        if (changed) {
          setSavedRows(current);
          setToast({ type: "danger", message: "Dữ liệu buổi học đã thay đổi. Kiểm tra bản nháp trước khi lưu lại." });
          return;
        }
        const payload = rows.map((row, index) => ({
          ...row,
          ...query,
          id: current[index].id,
          // Mock thay toàn bộ bản ghi, cần giữ kỳ từ phân công cho lịch sử cá nhân.
          ...(USE_MOCK ? { hocky: assignment.hocky } : {}),
        }));
        verifyWrite(await attendanceService.saveBatch(payload));
        verifying = true;
      }
      if (!resolveAssignment(scope, query)) return;
      const saved = await readSessionRows(query, result.students, assignment);
      if (!isCurrentSession(user)) return;
      const matches = saved.every((row, index) => row.id != null && row.trangThai === rows[index].trangThai);
      if (!matches && !reload) throw new Error("Dữ liệu đọc lại chưa khớp với bản nháp.");
      setSavedRows(saved);
      setNeedsVerification(false);
      if (matches) {
        setRows(saved);
        setShowErrors(false);
        setToast({ message: "Đã lưu danh sách điểm danh buổi học.", type: "success" });
      } else {
        setToast({ message: "Buổi đã tải lại nhưng chưa khớp với bản nháp. Bạn có thể lưu lại.", type: "danger" });
      }
    } catch (error) {
      if (isCurrentSession(user)) {
        setNeedsVerification(verifying);
        const message = verifying ? `Chưa xác minh được kết quả lưu. ${error.message}` : error.message;
        setToast({ message, type: "danger" });
      }
    } finally {
      pending.current = false;
      setBusy(false);
      setSaving(false);
    }
  }

  return (
    <>
      {rows.length > 0 && !needsVerification && <p role="status">{sessionLabel(savedRows, rows)}</p>}
      {toast && (
        <div className="sv3-feedback" role={toast.type === "danger" ? "alert" : "status"}>
          <Toast {...toast} />
        </div>
      )}
      <DataTable data={rows.map((row) => ({ ...row, id: row.hocsinhId }))} emptyText="Lớp chưa có học sinh." columns={[
        { key: "hoTen", title: "Học sinh" },
        { key: "tenLop", title: "Lớp" },
        { key: "tenMon", title: "Môn học" },
        { key: "trangThai", title: "Trạng thái chuyên cần", render: (row, index) => {
          const saved = savedRows[index];
          const invalid = showErrors && !statusLabel(row);
          const errorId = `attendance-error-${row.hocsinhId}`;
          return (
            <>
              <SelectField aria-label={`Trạng thái · ${row.hoTen}`} value={row.trangThai}
                options={[{ value: "", label: "Chọn trạng thái" }, ...statuses]}
                aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined}
                disabled={saving || needsVerification} onChange={(event) => {
                  const trangThai = event.target.value;
                  setToast(null);
                  setRows((previous) => previous.map((item) =>
                    item.hocsinhId === row.hocsinhId ? { ...item, trangThai } : item
                  ));
                }} />
              {invalid && <p id={errorId}>Chọn trạng thái.</p>}
              {saved.id != null && saved.trangThai !== row.trangThai && (
                <small>Đã lưu: {statusLabel(saved) ?? "Chưa có trạng thái hợp lệ"}</small>
              )}
            </>
          );
        } },
      ]} />
      {needsVerification ? (
        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => runSave(true)}>
          {saving ? "Đang tải lại…" : "Tải lại buổi điểm danh"}
        </button>
      ) : (
        <button type="button" className="btn btn-primary" disabled={saving || !rows.length} onClick={() => runSave()}>
          {saving ? "Đang lưu…" : "Lưu điểm danh"}
        </button>
      )}
    </>
  );
}
