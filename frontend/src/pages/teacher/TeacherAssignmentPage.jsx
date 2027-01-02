import { useSearchParams } from "react-router-dom";
import { SelectField } from "../../components/index.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import { loadTeachingAssignments, resolveAssignment } from "./teacherScope.js";

export default function TeacherAssignmentPage({ title, children, disabled = false, sessionFields }) {
  return (
    <ScopedPage role="GIAO_VIEN">
      {(user) => (
        <AssignmentPicker user={user} title={title} disabled={disabled} sessionFields={sessionFields}>
          {children}
        </AssignmentPicker>
      )}
    </ScopedPage>
  );
}

const filters = [
  { key: "namhocId", label: "Năm học", text: (row) => row.schoolYear?.tenNamhoc || "Chưa xác định" },
  { key: "hocky", label: "Học kỳ", text: (row) => `Học kỳ ${row.hocky}` },
  { key: "lopId", label: "Lớp", text: (row) => row.tenLop },
  { key: "monhocId", label: "Môn học", text: (row) => row.tenMon },
];

function filterOptions(rows, key, text) {
  const labels = new Map(rows.map((row) => [row[key] ?? "unknown", text(row)]));
  const options = Array.from(labels, ([value, label]) => ({ value, label }));
  if (key === "hocky") options.sort((a, b) => a.value - b.value);
  return options;
}

function AssignmentPicker({ user, title, children, disabled, sessionFields }) {
  const scope = useScopedResource(user, loadTeachingAssignments);
  const [params, setParams] = useSearchParams();
  const rows = scope.assignments ?? [];
  // Chỉ chọn mặc định khi mở từ menu. Không thay thế liên kết sai bằng một lớp khác.
  const id = params.get("phancongId") ?? rows[0]?.id;
  const assignment = resolveAssignment(scope, { phancongId: id });
  // Mỗi bộ lọc chỉ dùng các phân công thỏa những lựa chọn đứng trước nó.
  const fields = filters.map(({ key, label, text }, index) => {
    const previous = filters.slice(0, index);
    const matches = rows.filter((row) => previous.every((f) => row[f.key] === assignment?.[f.key]));
    const options = filterOptions(matches, key, text);
    if (!assignment && index === 0) options.unshift({ value: "", label: "Chọn năm học", disabled: true });

    function change(event) {
      const value = event.target.value;
      let candidates = matches.filter((row) => String(row[key] ?? "unknown") === value);
      if (disabled || !candidates.length) return;
      for (const field of filters.slice(index + 1)) {
        const same = candidates.filter((row) => row[field.key] === assignment?.[field.key]);
        if (same.length) candidates = same;
      }
      const updated = new URLSearchParams(params);
      updated.set("phancongId", candidates[0].id);
      setParams(updated);
    }

    return (
      <SelectField key={key} compact label={label} disabled={disabled || (!assignment && index > 0)}
        value={assignment ? assignment[key] ?? "unknown" : ""} options={options} onChange={change} />
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">Chọn năm học, học kỳ, lớp và môn học theo phân công giảng dạy.</p>
        </div>
      </div>
      {scope.status !== "ready" ? <ScopeStatus {...scope} /> : !rows.length ? (
        <p role="status">Bạn chưa được phân công lớp nào.</p>
      ) : (
        <>
          <div className="card sv3-assignment">
            {fields}
            {assignment && sessionFields}
          </div>
          {!assignment && <p role="alert">Phân công đã chọn không hợp lệ.</p>}
          {assignment && <div key={assignment.id}>{children(user, scope, assignment)}</div>}
        </>
      )}
    </div>
  );
}
