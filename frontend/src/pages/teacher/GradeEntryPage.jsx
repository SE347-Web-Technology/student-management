import { useCallback, useEffect, useRef, useState } from "react";
import { DataTable, InputField, Toast } from "../../components/index.js";
import { gradeService } from "../../services/gradeService.js";
import { catalogService } from "../../services/catalogService.js";
import { calcSubjectAverage } from "../../utils/gradeCalculator.js";
import { formatAverage, subjectResult } from "../student/gradeSummary.js";
import { SubjectClassification, useGradeCards } from "../student/GradePresentation.jsx";
import { isValidScore } from "../../utils/validators.js";
import { isCurrentSession, positiveId } from "../student/academicScope.js";
import { ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import TeacherAssignmentPage from "./TeacherAssignmentPage.jsx";
import { checkCurrentRoster, loadClassStudents, resolveAssignment, verifyWrite } from "./teacherScope.js";

export default function GradeEntryPage() {
  const [saving, setSaving] = useState(false);
  return (
    <div className="sv3-grades-page">
      <TeacherAssignmentPage title="Nhập & Tra cứu điểm" disabled={saving}>
        {(user, scope, assignment) => <AssignedGrades {...{ user, scope, assignment, saving, setSaving }} />}
      </TeacherAssignmentPage>
    </div>
  );
}

async function readGrades({ lopId, monhocId, hocky, phancongId }, students) {
  const grades = await gradeService.getGrades({ lopId, monhocId, hocky });
  if (!Array.isArray(grades)) throw new Error("Bảng điểm trả về không hợp lệ.");
  const byStudent = new Map();
  const roster = new Set(students.map((student) => positiveId(student.id)));
  for (const row of grades) {
    const id = positiveId(row?.hocsinhId);
    if (!roster.has(id) || Number(row.lopId) !== lopId
      || Number(row.monhocId) !== monhocId || Number(row.hocky) !== hocky) continue;
    if (row.phancongId != null && positiveId(row.phancongId) !== phancongId) {
      throw new Error("Bảng điểm không khớp với phân công đã chọn.");
    }
    if (byStudent.has(id) || (row.thuongXuyen != null && !Array.isArray(row.thuongXuyen))) {
      throw new Error("Bảng điểm có dòng trùng hoặc điểm thường xuyên không hợp lệ.");
    }
    byStudent.set(id, row);
  }
  return students.map((student) => ({
    ...byStudent.get(positiveId(student.id)),
    hasGrade: byStudent.has(positiveId(student.id)),
    id: student.id,
    hocsinhId: student.id,
    hoTen: student.hoTen,
    tenLop: student.tenLop,
  }));
}

function AssignedGrades({ user, scope, assignment, saving, setSaving }) {
  const load = useCallback(async () => {
    if (!resolveAssignment(scope, assignment)) return { status: "stale" };
    const [students, rules] = await Promise.all([loadClassStudents(assignment.lopId), catalogService.getRules()]);
    if (!resolveAssignment(scope, assignment)) return { status: "stale" };
    if (!Number.isFinite(rules?.diemDatMon)) throw new Error("Chưa có ngưỡng đạt hợp lệ.");
    const rows = students.length ? await readGrades(assignment, students) : [];
    return { status: "ready", rows, students, threshold: rules.diemDatMon };
  }, [scope, assignment]);
  const result = useScopedResource(user, load);
  if (result.status !== "ready") return <ScopeStatus {...result} />;
  return <GradeTable {...{ user, scope, assignment, result, saving, setSaving }} />;
}

const hasScore = (value) => value != null && value !== "";
const normalizedScore = (value) => String(value).replace(",", ".");
const validScore = (value) => !hasScore(value)
  || (/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalizedScore(value)) && isValidScore(normalizedScore(value)));
const scoreNumber = (value) => hasScore(value) ? Number(normalizedScore(value)) : null;

const examFields = [
  { key: "giuaKy", title: "Giữa kỳ" },
  { key: "cuoiKy", title: "Cuối kỳ" },
];

function draftScores(row) {
  return {
    thuongXuyen: (row.thuongXuyen ?? []).filter(hasScore).map(scoreNumber),
    giuaKy: scoreNumber(row.giuaKy),
    cuoiKy: scoreNumber(row.cuoiKy),
  };
}

function useKeyboardInset(showCards) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!showCards || !viewport) return;
    const measure = () => setInset(viewport.scale === 1
      ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0);
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, [showCards]);
  return showCards ? inset : 0;
}

function GradeTable({ user, scope, assignment, result, saving, setSaving }) {
  const { students, threshold } = result;
  const [rows, setRows] = useState(result.rows);
  const [extraColumns, setExtraColumns] = useState(0);
  const showCards = useGradeCards();
  const keyboardInset = useKeyboardInset(showCards);
  const initialTxCount = Math.max(2, ...result.rows.map((row) => row.thuongXuyen?.length ?? 0));
  const [toast, setToast] = useState(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const pending = useRef(false);
  const editor = useRef(null);

  const updateField = (hocsinhId, updater) => {
    setToast(null);
    setNeedsVerification(false);
    setRows((previous) => previous.map((row) =>
      row.hocsinhId === hocsinhId ? updater(row) : row
    ));
  };

  async function handleSave() {
    const active = resolveAssignment(scope, assignment);
    if (!active || !rows.length || saving || pending.current) return;
    if (rows.some((row) => [...(row.thuongXuyen ?? []), row.giuaKy, row.cuoiKy].some((value) => !validScore(value)))) {
      editor.current?.querySelector('input[aria-invalid="true"]')?.focus();
      setToast({ message: "Điểm phải nằm trong khoảng 0 đến 10.", type: "danger" });
      return;
    }
    const { lopId, monhocId, hocky, phancongId } = active;
    const payload = rows.map((row) => ({
      hocsinhId: row.hocsinhId, lopId, monhocId, hocky, phancongId,
      ...draftScores(row),
    }));
    pending.current = true;
    setSaving(true);
    setToast(null);
    try {
      await checkCurrentRoster(user, active, rows);
      if (!isCurrentSession(user)) return;
      // Khi lần ghi đã được xác nhận, chỉ thử đọc lại cho đến khi bản nháp thay đổi.
      if (!needsVerification) {
        verifyWrite(await gradeService.saveBatch(payload));
      }
      if (!resolveAssignment(scope, assignment)) return;
      let saved;
      try {
        saved = await readGrades(active, students);
      } catch (error) {
        if (!isCurrentSession(user)) return;
        setNeedsVerification(true);
        throw new Error(`Chưa xác minh được lần lưu bảng điểm. ${error.message}`);
      }
      if (!isCurrentSession(user)) return;
      setNeedsVerification(false);
      const matches = saved.every((row, index) => {
        const expected = payload[index];
        return row.hasGrade
          && Array.isArray(row.thuongXuyen)
          && row.thuongXuyen.length === expected.thuongXuyen.length
          && row.thuongXuyen.every((score, i) => score === expected.thuongXuyen[i])
          && (row.giuaKy ?? null) === expected.giuaKy && (row.cuoiKy ?? null) === expected.cuoiKy
          && row.diemTrungBinh === calcSubjectAverage(expected.thuongXuyen, expected.giuaKy, expected.cuoiKy);
      });
      if (!matches) {
        throw new Error("Chưa xác minh được lần lưu bảng điểm. Dữ liệu đọc lại không khớp. Kiểm tra bản nháp trước khi lưu lại.");
      }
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
    const invalid = !validScore(value);
    return (
      <InputField type="text" inputMode="decimal" aria-label={`${label} · ${row.hoTen}`}
        aria-invalid={invalid} disabled={saving} style={{ width: "100%", minWidth: 0 }}
        error={invalid ? "Nhập điểm từ 0 đến 10." : undefined}
        value={value ?? ""} onChange={(event) => update(event.target.value)} />
    );
  }

  const displayRows = rows.map((row) => {
    const valid = [...(row.thuongXuyen ?? []), row.giuaKy, row.cuoiKy].every(validScore);
    const grade = valid
      ? subjectResult(draftScores(row), threshold)
      : { diemTrungBinh: null, xepLoai: "Điểm không hợp lệ", dat: null };
    return { ...row, result: grade };
  });

  const fields = [
    ...Array.from({ length: initialTxCount + extraColumns }, (_, index) => ({
      key: `tx${index}`, title: `TX ${index + 1}`,
      value: (row) => row.thuongXuyen?.[index],
      update(row, value) {
        const thuongXuyen = Array.from(row.thuongXuyen ?? []);
        thuongXuyen[index] = value;
        return { ...row, thuongXuyen };
      },
    })),
    ...examFields.map(({ key, title }) => ({
      key, title, value: (row) => row[key], update: (row, value) => ({ ...row, [key]: value }),
    })),
  ].map(({ key, title, value, update }) => ({
    key, title,
    render: (row) => scoreInput(row, title, value(row), (score) =>
      updateField(row.hocsinhId, (old) => update(old, score))),
  }));

  const studentName = (row) => (
    <>
      {row.hoTen}
      {!row.hasGrade && <small className="sv3-grade-note">Chưa có dòng điểm</small>}
    </>
  );

  if (!rows.length) return <p role="status">Lớp chưa có học sinh.</p>;

  return (
    <form ref={editor} className="card sv3-grade-editor" onSubmit={(event) => { event.preventDefault(); handleSave(); }}
      style={{ "--sv3-keyboard-inset": `${keyboardInset}px` }}>
      <div className="sv3-grade-actions">
        <button type="button" className="btn btn-outline" disabled={saving}
          onClick={() => setExtraColumns((count) => count + 1)}>Thêm cột TX</button>
      </div>
      {showCards ? (
        <div className="sv3-grade-cards">
          {displayRows.map((row) => (
            <article className="card" key={row.hocsinhId}>
              <h2>{studentName(row)}</h2>
              <p>{row.tenLop}</p>
              <div className="sv3-grade-fields">
                {fields.map((field) => (
                  <div key={field.key}><span aria-hidden="true">{field.title}</span>{field.render(row)}</div>
                ))}
              </div>
              <div className="sv3-grade-outcome">
                <span>ĐTB môn {formatAverage(row.result.diemTrungBinh)}</span>
                <SubjectClassification row={row.result} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <DataTable data={displayRows} columns={[
          { key: "hoTen", title: "Họ và tên", render: studentName },
          { key: "tenLop", title: "Lớp" },
          ...fields,
          { key: "diemTrungBinh", title: "ĐTB môn", render: (row) => formatAverage(row.result.diemTrungBinh) },
          { key: "xepLoai", title: "Xếp loại", render: (row) => <SubjectClassification row={row.result} /> },
        ]} />
      )}
      <div className="sv3-grade-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {needsVerification
            ? (saving ? "Đang kiểm tra…" : "Kiểm tra lại bảng điểm")
            : (saving ? "Đang lưu…" : "Lưu bảng điểm")}
        </button>
        {toast && (
          <div className="sv3-feedback" role={toast.type === "danger" ? "alert" : "status"}>
            <Toast {...toast} />
          </div>
        )}
      </div>
    </form>
  );
}
