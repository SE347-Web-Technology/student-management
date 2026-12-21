// [SV3] Tra cứu lịch sử điểm danh cá nhân (P03)
import { useCallback, useState } from "react";
import { DataTable, SelectField, StatCard } from "../../components/index.js";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { UNKNOWN_ATTENDANCE_TERM } from "./attendanceSummary.js";
import { loadAttendance } from "./studentScope.js";

const STATUS_LABEL = {
  CO_MAT: { text: "Có mặt", cls: "badge-success" },
  VANG_CO_PHEP: { text: "Vắng có phép", cls: "badge-warning" },
  VANG_KHONG_PHEP: { text: "Vắng không phép", cls: "badge-danger" },
};

export default function StudentAttendancePage() {
  return <ScopedPage role="PHU_HUYNH">{(user) => <StudentAttendance user={user} />}</ScopedPage>;
}

function StudentAttendance({ user }) {
  const [semester, setSemester] = useState(1);
  const load = useCallback(() => loadAttendance(semester), [semester]);
  const result = useScopedResource(user, load);
  const summary = result.data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lịch sử điểm danh chuyên cần (P03)</h1>
          <p className="page-subtitle">Theo dõi tình trạng có mặt / vắng theo buổi học</p>
        </div>
      </div>

      <SelectField label="Học kỳ" aria-label="Học kỳ" value={semester}
        onChange={(event) => setSemester(Number(event.target.value))}
        options={[1, 2].map((value) => ({ value, label: `Học kỳ ${value}` }))} />

      {result.status !== "ready" ? <ScopeStatus {...result} /> : <>
        {summary.status === "unknown-semester" && (
          <p role="status">{UNKNOWN_ATTENDANCE_TERM}. Đang hiển thị toàn bộ lịch sử của học sinh.</p>
        )}
        <div className="grid-stats">
          <StatCard title="Số buổi có mặt" value={summary.present ?? "—"} />
          <StatCard title="Số buổi vắng" value={summary.absent ?? "—"} />
        </div>

        <div className="card">
          <DataTable
            data={summary.rows}
            emptyText="Chưa có lịch sử điểm danh"
            columns={[
              { key: "ngay", title: "Ngày học", render: (row) => row.ngay.split("-").reverse().join("/") },
              { key: "tenMon", title: "Môn học", render: (row) => row.tenMon || "—" },
              { key: "buoiHoc", title: "Buổi", render: (row) => row.buoiHoc === "SANG" ? "Sáng" : "Chiều" },
              {
                key: "trangThai",
                title: "Trạng thái",
                render: (r) => {
                  const st = STATUS_LABEL[r.trangThai] || { text: r.trangThai, cls: "" };
                  return <span className={`badge ${st.cls}`}>{st.text}</span>;
                },
              },
            ]}
          />
        </div>
      </>}
    </div>
  );
}
