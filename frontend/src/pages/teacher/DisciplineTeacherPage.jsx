import { useCallback, useRef, useState } from "react";
import { InputField, SelectField, Toast } from "../../components/index.js";
import { disciplineService } from "../../services/disciplineService.js";
import { isCurrentSession, isSchoolDate, positiveId } from "../student/academicScope.js";
import DisciplineHistory, { disciplineTypes } from "../student/DisciplineHistory.jsx";
import { ScopedPage, ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import { loadDisciplineRows, sameDisciplineRecord } from "../student/studentScope.js";
import { loadClassStudents, loadTeacherScope, verifyWrite } from "./teacherScope.js";

async function loadRoster() {
  const scope = await loadTeacherScope();
  if (scope.status !== "ready") return scope;
  const classIds = [...new Set(scope.assignments.map((row) => row.lopId))];
  const groups = await Promise.all(classIds.map(loadClassStudents));
  return { ...scope, classIds, students: groups.flat() };
}

function canRecord(scope, student) {
  return isCurrentSession(scope.user) && student && scope.classIds.includes(positiveId(student.lopId));
}

async function checkStudentAccess(user, student) {
  const scope = await loadTeacherScope();
  const lopId = positiveId(student.lopId);
  if (!isCurrentSession(user) || !scope.assignments?.some((row) => row.lopId === lopId)) {
    throw new Error("Phân công đã thay đổi. Vui lòng tải lại trang.");
  }
  const students = await loadClassStudents(lopId);
  if (!isCurrentSession(user) || !students.some((row) => positiveId(row.id) === positiveId(student.id))) {
    throw new Error("Học sinh không còn thuộc lớp được phân công.");
  }
}

export default function DisciplineTeacherPage() {
  return <ScopedPage role="GIAO_VIEN">{(user) => <DisciplineRoster user={user} />}</ScopedPage>;
}

function DisciplineRoster({ user }) {
  const scope = useScopedResource(user, loadRoster);
  const [selected, setSelected] = useState("");
  const [selectionLocked, setSelectionLocked] = useState(false);
  const [attempts, setAttempts] = useState(new Map());
  const student = scope.students?.find((row) => positiveId(row.id) === positiveId(selected));
  // Giữ lần ghi chưa xác minh theo từng học sinh khi giáo viên chuyển lựa chọn.
  function finishSave(attempt) {
    setSelectionLocked(false);
    setAttempts((current) => {
      const next = new Map(current);
      if (attempt) next.set(student.id, attempt);
      else next.delete(student.id);
      return next;
    });
  }

  const studentPicker = scope.status === "ready" && (
    <SelectField label="Học sinh" aria-label="Học sinh" value={student?.id ?? ""}
      disabled={selectionLocked} onChange={(event) => setSelected(event.target.value)}
      options={[{ value: "", label: "Chọn học sinh" }, ...scope.students.map((row) => ({
        value: row.id, label: `${row.hoTen} (${row.tenLop})`,
      }))]} />
  );
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kỷ luật – Khen thưởng</h1>
          <p className="page-subtitle">Chọn học sinh để xem lịch sử hoặc thêm ghi nhận mới.</p>
        </div>
      </div>
      {scope.status !== "ready" ? <ScopeStatus {...scope} /> : !scope.students.length ? (
        <p role="status">{scope.classIds.length ? "Các lớp được phân công chưa có học sinh." : "Bạn chưa được phân công lớp nào."}</p>
      ) : canRecord(scope, student) ? (
        <DisciplineForm key={student.id} user={user} student={student} unverified={attempts.get(student.id)}
          saving={selectionLocked} onStart={() => setSelectionLocked(true)} onFinish={finishSave}>
          {studentPicker}
        </DisciplineForm>
      ) : <div className="card">{studentPicker}</div>}
    </div>
  );
}

function DisciplineForm({ user, student, unverified, saving, onStart, onFinish, children }) {
  const [form, setForm] = useState(unverified?.draft ?? { loai: "KHEN_THUONG", noiDung: "", hinhThuc: "", ngayGhinhan: "" });
  const [toast, setToast] = useState(null);
  const [contentError, setContentError] = useState("");
  const [revision, refresh] = useState(0);
  const [confirmedItems, setConfirmedItems] = useState(null);
  const pending = useRef(false);
  const hocsinhId = positiveId(student.id);
  const load = useCallback(async () => {
    await checkStudentAccess(user, student);
    return { status: "ready", items: await loadDisciplineRows(hocsinhId) };
  }, [user, student, hocsinhId, revision]);
  const initialHistory = useScopedResource(user, load);
  const history = confirmedItems ? { status: "ready", items: confirmedItems } : initialHistory;
  const formLocked = saving || Boolean(unverified);

  function edit(field) {
    return (event) => {
      setToast(null);
      setForm({ ...form, [field]: event.target.value });
      if (field === "noiDung") setContentError("");
    };
  }

  async function saveOrVerify(verification) {
    if (pending.current || !isCurrentSession(user)) return;
    pending.current = true;
    onStart();
    setToast(null);
    let attempt = verification;
    try {
      await checkStudentAccess(user, student);
      if (!attempt) {
        const payload = { ...form, hocsinhId, noiDung: form.noiDung.trim() };
        attempt = { draft: form, payload, previousIds: new Set(history.items.map((row) => positiveId(row.id))) };
        const result = await disciplineService.create(payload);
        if (result?.success === false) {
          attempt = null;
          verifyWrite(result);
        }
        attempt.acknowledged = true;
        attempt.savedId = positiveId((result?.success === true ? result.data : result)?.id);
        if (!isCurrentSession(user)) return;
        await checkStudentAccess(user, student);
      }
      const items = await loadDisciplineRows(hocsinhId);
      if (!isCurrentSession(user)) return;
      setConfirmedItems(items);
      const matches = items.filter((row) => {
        const id = positiveId(row.id);
        return !attempt.previousIds.has(id) && (!attempt.savedId || id === attempt.savedId) &&
          sameDisciplineRecord(row, attempt.payload);
      });
      if (matches.length === 1) {
        setForm((draft) => ({ ...draft, noiDung: "", hinhThuc: "" }));
        setToast({ message: "Đã ghi nhận thông tin thành công.", type: "success" });
      } else if (!matches.length && !attempt.acknowledged) {
        setToast({ message: "Chưa tìm thấy ghi nhận trong lịch sử. Bạn có thể thử lưu lại.", type: "danger" });
      } else {
        throw new Error("Lịch sử đọc lại chưa xác nhận được bản ghi vừa gửi.");
      }
      attempt = null;
    } catch (error) {
      if (isCurrentSession(user)) {
        const message = attempt ? `Chưa xác minh được kết quả lưu. ${error.message}` : error.message;
        setToast({ message, type: "danger" });
      }
    } finally {
      pending.current = false;
      if (isCurrentSession(user)) onFinish(attempt);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (unverified || history.status !== "ready") return;
    if (!form.noiDung.trim()) {
      setContentError("Nhập nội dung ghi nhận.");
      return;
    }
    if (!disciplineTypes.some(({ value }) => value === form.loai) || !isSchoolDate(form.ngayGhinhan)) {
      setToast({ type: "danger", message: "Kiểm tra lại loại và ngày ghi nhận." });
      return;
    }
    saveOrVerify(null);
  }

  return (
    <>
      {toast && (
        <div className="sv3-feedback" role={toast.type === "danger" ? "alert" : "status"}>
          <Toast {...toast} />
        </div>
      )}
      {unverified && !toast && !saving && (
        <p role="status">Lần lưu trước chưa được xác minh. Hãy tải lại lịch sử để kiểm tra.</p>
      )}
      <form className="card" onSubmit={handleSubmit}>
        <h2 className="card-title">Ghi nhận mới</h2>
        {children}
        <div className="grid-2">
          <SelectField label="Loại ghi nhận" aria-label="Loại ghi nhận" value={form.loai} onChange={edit("loai")} options={disciplineTypes} disabled={formLocked} />
          <InputField label="Nội dung *" aria-label="Nội dung" value={form.noiDung} onChange={edit("noiDung")}
            error={contentError} aria-invalid={Boolean(contentError)} required
            onInvalid={() => setContentError("Nhập nội dung ghi nhận.")} disabled={formLocked} />
          <InputField label="Hình thức" aria-label="Hình thức" value={form.hinhThuc} onChange={edit("hinhThuc")} disabled={formLocked} />
          <InputField label="Ngày ghi nhận" aria-label="Ngày ghi nhận" type="date" value={form.ngayGhinhan} onChange={edit("ngayGhinhan")} required disabled={formLocked} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={formLocked || history.status !== "ready"}>
          {saving && !unverified ? "Đang lưu…" : "Lưu ghi nhận"}
        </button>
        {unverified && (
          <button type="button" className="btn" disabled={saving} onClick={() => saveOrVerify(unverified)}>
            {saving ? "Đang tải lại…" : "Tải lại lịch sử"}
          </button>
        )}
      </form>
      <div className="card">
        <h2 className="card-title">Lịch sử ghi nhận</h2>
        {history.status === "ready" ? <DisciplineHistory items={history.items} /> : <ScopeStatus {...history} />}
        {history.status === "error" && !unverified && (
          <button type="button" className="btn" onClick={() => refresh((value) => value + 1)}>Tải lại lịch sử</button>
        )}
      </div>
    </>
  );
}
