import { useSearchParams } from "react-router-dom";
import { SelectField } from "../../components/index.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "../student/ScopedPage.jsx";
import { assignmentLabel, loadTeacherScope, resolveAssignment } from "./teacherScope.js";

export default function TeacherAssignmentPage({ title, children, disabled = false }) {
  return (
    <ScopedPage role="GIAO_VIEN">
      {(user) => <AssignmentPicker user={user} title={title} disabled={disabled}>{children}</AssignmentPicker>}
    </ScopedPage>
  );
}

function AssignmentPicker({ user, title, children, disabled }) {
  const scope = useScopedResource(user, loadTeacherScope);
  const [params, setParams] = useSearchParams();
  const selection = params.get("phancongId") ?? "";
  const assignment = resolveAssignment(scope, { phancongId: selection });
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">Chọn lớp, môn học và học kỳ theo phân công giảng dạy.</p>
        </div>
      </div>
      {scope.status !== "ready" ? <ScopeStatus {...scope} /> : !scope.assignments.length ? (
        <p role="status">Bạn chưa được phân công lớp nào.</p>
      ) : (
        <>
          <div className="card sv3-assignment">
            <SelectField label="Phân công" aria-label="Phân công" disabled={disabled} value={assignment?.id ?? ""}
              options={[
                { value: "", label: "Chọn lớp · môn · học kỳ" },
                ...scope.assignments.map((row) => ({ value: row.id, label: assignmentLabel(row) })),
              ]}
              onChange={(event) => setParams(event.target.value ? { phancongId: event.target.value } : {})} />
          </div>
          {selection && !assignment && <p role="alert">Phân công đã chọn không hợp lệ.</p>}
          {assignment && <div key={assignment.id}>{children(user, scope, assignment)}</div>}
        </>
      )}
    </div>
  );
}
