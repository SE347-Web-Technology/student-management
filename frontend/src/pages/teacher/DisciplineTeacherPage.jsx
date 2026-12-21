import { useCallback, useRef, useState } from "react";
import { DataTable, InputField, SelectField, Toast } from "../../components/index.js";
import { disciplineService } from "../../services/disciplineService.js";
import { isCurrentSession, positiveId } from "../student/academicScope.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import { loadDisciplineRows } from "../student/studentScope.js";
import { loadClassStudents, loadTeacherScope, verifyWrite } from "./teacherScope.js";

const types = [
  { value: "KHEN_THUONG", label: "Khen thưởng" },
  { value: "KY_LUAT", label: "Kỷ luật" },
];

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
  if (!students.some((row) => positiveId(row.id) === positiveId(student.id))) {
    throw new Error("Học sinh không còn thuộc lớp được phân công.");
  }
}

export default function DisciplineTeacherPage() {
  return <ScopedPage role="GIAO_VIEN">{(user) => <DisciplineRoster user={user} />}</ScopedPage>;
}

function DisciplineRoster({ user }) {
  const scope = useScopedResource(user, loadRoster);
  const [selected, setSelected] = useState("");
  const student = scope.students?.find((row) => positiveId(row.id) === positiveId(selected));
  return (
    <div>
      <h1 className="page-title">Ghi nhận Kỷ luật – Khen thưởng</h1>
      {scope.status !== "ready" ? <ScopeStatus {...scope} /> : !scope.students.length ? (
        <p role="status">{scope.classIds.length ? "Các lớp được phân công chưa có học sinh." : "Bạn chưa được phân công lớp nào."}</p>
      ) : (
        <div className="card">
          <SelectField label="Học sinh" aria-label="Học sinh" value={student?.id ?? ""}
            onChange={(event) => setSelected(event.target.value)}
            options={[{ value: "", label: "Chọn học sinh" }, ...scope.students.map((row) => ({
              value: row.id, label: `${row.hoTen} (${row.tenLop})`,
            }))]} />
          {canRecord(scope, student) && <DisciplineForm key={student.id} {...{ user, scope, student }} />}
        </div>
      )}
    </div>
  );
}

function DisciplineForm({ user, scope, student }) {
  const [form, setForm] = useState({ loai: "KHEN_THUONG", noiDung: "", hinhThuc: "", ngayGhinhan: "" });
  const [toast, setToast] = useState(null);
  const [contentError, setContentError] = useState("");
  const [saving, setSaving] = useState(false);
  const [revision, refresh] = useState(0);
  const pending = useRef(false);
  const load = useCallback(async () => {
    await checkStudentAccess(scope.user, student);
    if (!canRecord(scope, student)) return { status: "stale" };
    return { status: "ready", items: await loadDisciplineRows(positiveId(student.id)) };
  }, [scope, student, revision]);
  const history = useScopedResource(user, load);

  function edit(field) {
    return (event) => {
      setToast(null);
      setForm({ ...form, [field]: event.target.value });
      if (field === "noiDung") setContentError("");
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current || !canRecord(scope, student)) return;
    const noiDung = form.noiDung.trim();
    if (!noiDung) {
      setContentError("Nhập nội dung ghi nhận.");
      return;
    }
    pending.current = true;
    setSaving(true);
    setToast(null);
    try {
      await checkStudentAccess(user, student);
      if (!canRecord(scope, student)) return;
      const hocsinhId = positiveId(student.id);
      verifyWrite(await disciplineService.create({ ...form, hocsinhId, noiDung }));
      if (!canRecord(scope, student)) return;
      setForm({ ...form, noiDung: "", hinhThuc: "" });
      refresh((value) => value + 1);
      setToast({ message: "Đã ghi nhận thông tin thành công.", type: "success" });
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
      <form onSubmit={handleSubmit}>
        <div className="grid-2">
          <SelectField label="Loại ghi nhận" aria-label="Loại ghi nhận" value={form.loai} onChange={edit("loai")} options={types} disabled={saving} />
          <InputField label="Nội dung *" aria-label="Nội dung" value={form.noiDung} onChange={edit("noiDung")}
            error={contentError} aria-invalid={Boolean(contentError)} required disabled={saving} />
          <InputField label="Hình thức" aria-label="Hình thức" value={form.hinhThuc} onChange={edit("hinhThuc")} disabled={saving} />
          <InputField label="Ngày ghi nhận" aria-label="Ngày ghi nhận" type="date" value={form.ngayGhinhan} onChange={edit("ngayGhinhan")} required disabled={saving} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Đang lưu…" : "Lưu ghi nhận"}</button>
      </form>
      {history.status !== "ready" ? <ScopeStatus {...history} /> : (
        <DataTable data={history.items} emptyText="Chưa có ghi nhận" columns={[
          { key: "loai", title: "Loại", render: (row) => (
            <span className={`badge ${row.loai === "KHEN_THUONG" ? "badge-success" : "badge-warning"}`}>
              {types.find(({ value }) => value === row.loai)?.label}
            </span>
          ) },
          { key: "noiDung", title: "Nội dung" },
          { key: "hinhThuc", title: "Hình thức" },
          { key: "ngayGhinhan", title: "Ngày ghi nhận" },
        ]} />
      )}
    </>
  );
}
