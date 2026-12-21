import { useCallback, useRef, useState } from "react";
import { DataTable, Toast } from "../../components/index.js";
import { gradeService } from "../../services/gradeService.js";
import { catalogService } from "../../services/catalogService.js";
import { calcSubjectAverage, classifyGrade } from "../../utils/gradeCalculator.js";
import { isValidScore } from "../../utils/validators.js";
import { isCurrentSession, positiveId } from "../student/academicScope.js";
import { ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import TeacherAssignmentPage from "./TeacherAssignmentPage.jsx";
import { checkCurrentRoster, loadClassStudents, resolveAssignment, verifyWrite } from "./teacherScope.js";

export default function GradeEntryPage() {
  return (
    <TeacherAssignmentPage title="Nhập & Tra cứu điểm">
      {(user, scope, assignment) => <AssignedGrades {...{ user, scope, assignment }} />}
    </TeacherAssignmentPage>
  );
}

async function readGrades({ lopId, monhocId, hocky }, students) {
  const grades = await gradeService.getGrades({ lopId, monhocId, hocky });
  if (!Array.isArray(grades)) throw new Error("Bảng điểm trả về không hợp lệ.");
  const byStudent = new Map(grades.filter((row) =>
    Number(row.lopId) === lopId && Number(row.monhocId) === monhocId && Number(row.hocky) === hocky
  ).map((row) => [positiveId(row.hocsinhId), row]));
  return students.map((student) => ({
    ...byStudent.get(positiveId(student.id)),
    id: student.id,
    hocsinhId: student.id,
    hoTen: student.hoTen,
    tenLop: student.tenLop,
  }));
}

function AssignedGrades({ user, scope, assignment }) {
  const load = useCallback(async () => {
    if (!resolveAssignment(scope, assignment)) return { status: "stale" };
    const [students, rules] = await Promise.all([loadClassStudents(assignment.lopId), catalogService.getRules()]);
    if (!resolveAssignment(scope, assignment)) return { status: "stale" };
    if (typeof rules?.diemDatMon !== "number") throw new Error("Chưa có ngưỡng đạt hợp lệ.");
    const rows = students.length ? await readGrades(assignment, students) : [];
    return { status: "ready", rows, students, threshold: rules.diemDatMon };
  }, [scope, assignment]);
  const result = useScopedResource(user, load);
  if (result.status !== "ready") return <ScopeStatus {...result} />;
  return <GradeTable {...{ user, scope, assignment, result }} />;
}

const hasScore = (value) => value != null && value !== "";
const validScore = (value) => !hasScore(value) || isValidScore(value);

function GradeTable({ user, scope, assignment, result }) {
  const { students, threshold } = result;
  const [rows, setRows] = useState(result.rows);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  const updateField = (hocsinhId, updater) => {
    setToast(null);
    setRows((previous) => previous.map((row) =>
      row.hocsinhId === hocsinhId ? updater(row) : row
    ));
  };

  async function handleSave() {
    const active = resolveAssignment(scope, assignment);
    if (!active || !rows.length || pending.current) return;
    if (rows.some((row) => [...(row.thuongXuyen ?? []), row.giuaKy, row.cuoiKy].some((value) => !validScore(value)))) {
      setToast({ message: "Điểm phải nằm trong khoảng 0 đến 10.", type: "danger" });
      return;
    }
    const { lopId, monhocId, hocky, phancongId } = active;
    const payload = rows.map((row) => ({
      hocsinhId: row.hocsinhId, lopId, monhocId, hocky, phancongId,
      thuongXuyen: (row.thuongXuyen ?? []).filter(hasScore).map(Number),
      giuaKy: hasScore(row.giuaKy) ? Number(row.giuaKy) : null,
      cuoiKy: hasScore(row.cuoiKy) ? Number(row.cuoiKy) : null,
    }));
    pending.current = true;
    setSaving(true);
    setToast(null);
    try {
      await checkCurrentRoster(user, active, rows);
      if (!isCurrentSession(user)) return;
      verifyWrite(await gradeService.saveBatch(payload));
      if (!resolveAssignment(scope, assignment)) return;
      const saved = await readGrades(active, students);
      if (!isCurrentSession(user)) return;
      const matches = saved.every((row, index) => {
        const expected = payload[index];
        return JSON.stringify(row.thuongXuyen ?? []) === JSON.stringify(expected.thuongXuyen)
          && (row.giuaKy ?? null) === expected.giuaKy && (row.cuoiKy ?? null) === expected.cuoiKy;
      });
      if (!matches) throw new Error("Dữ liệu đọc lại chưa khớp với bảng điểm đã gửi.");
      setRows(saved);
      setToast({ message: "Đã lưu bảng điểm.", type: "success" });
    } catch (error) {
      if (isCurrentSession(user)) setToast({ message: error.message, type: "danger" });
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  function scoreInput(row, label, value, update) {
    return <input type="number" step="any" aria-label={`${label} · ${row.hoTen}`}
      aria-invalid={!validScore(value)} disabled={saving}
      className={`score-input ${validScore(value) ? "" : "invalid"}`}
      value={value ?? ""} onChange={(event) => update(event.target.value)} />;
  }

  const displayRows = rows.map((row) => {
    const scores = [...(row.thuongXuyen ?? []), row.giuaKy, row.cuoiKy];
    const valid = scores.every(validScore);
    const avg = valid ? calcSubjectAverage(row.thuongXuyen, row.giuaKy, row.cuoiKy) : null;
    return {
      ...row,
      diemTrungBinh: avg,
      xepLoai: valid ? classifyGrade(avg) : "Điểm không hợp lệ",
      dat: avg !== null && avg >= threshold,
    };
  });

  const txCount = Math.max(2, ...rows.map((row) => row.thuongXuyen?.length ?? 0));
  const txColumns = Array.from({ length: txCount }, (_, index) => ({
    key: `tx${index}`, title: `TX ${index + 1}`,
    render: (row) => scoreInput(row, `TX ${index + 1}`, row.thuongXuyen?.[index], (value) =>
      updateField(row.hocsinhId, (old) => {
        const thuongXuyen = [...(old.thuongXuyen ?? [])];
        while (thuongXuyen.length <= index) thuongXuyen.push("");
        thuongXuyen[index] = value;
        return { ...old, thuongXuyen };
      })
    ),
  }));

  return (
    <div className="card">
      {toast && <Toast {...toast} />}
      <DataTable data={displayRows} emptyText="Lớp chưa có học sinh." columns={[
        { key: "hoTen", title: "Họ và tên" },
        { key: "tenLop", title: "Lớp" },
        ...txColumns,
        ...[["giuaKy", "Giữa kỳ"], ["cuoiKy", "Cuối kỳ"]].map(([key, title]) => ({
          key, title, render: (row) => scoreInput(row, title, row[key], (value) =>
            updateField(row.hocsinhId, (old) => ({ ...old, [key]: value }))
          ),
        })),
        { key: "diemTrungBinh", title: "ĐTB môn", render: (row) => row.diemTrungBinh ?? "—" },
        { key: "xepLoai", title: "Xếp loại", render: (row) =>
          row.diemTrungBinh == null ? row.xepLoai : (
            <span className={`badge ${row.dat ? "badge-success" : "badge-danger"}`}>{row.xepLoai}</span>
          ),
        },
      ]} />
      <button type="button" className="btn btn-primary" disabled={saving || !rows.length} onClick={handleSave}>
        {saving ? "Đang lưu…" : "Lưu bảng điểm"}
      </button>
    </div>
  );
}
