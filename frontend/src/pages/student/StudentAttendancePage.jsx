// [SV3] Tra cứu lịch sử điểm danh cá nhân (P03)
import { useCallback, useState } from "react";
import { Badge, DataTable, StatCard } from "../../components/index.js";
import SemesterSelect from "./SemesterSelect.jsx";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { UNKNOWN_ATTENDANCE_TERM } from "./attendanceSummary.js";
import { loadAttendance } from "./studentScope.js";

const STATUS_LABEL = {
  CO_MAT: { text: "Có mặt", tone: "green" },
  VANG_CO_PHEP: { text: "Vắng có phép", tone: "amber" },
  VANG_KHONG_PHEP: { text: "Vắng không phép", tone: "red" },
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
          <h1 className="page-title">Lịch sử điểm danh</h1>
          <p className="page-subtitle">Theo dõi số buổi có mặt và vắng theo học kỳ.</p>
        </div>
        <SemesterSelect value={semester} onChange={setSemester} />
      </div>
      {result.status !== "ready" ? <ScopeStatus {...result} /> : <>
        {summary.status === "unknown-semester" && (
          <p role="status">{UNKNOWN_ATTENDANCE_TERM}. Đang hiển thị toàn bộ lịch sử của học sinh.</p>
        )}
        <div className="grid-stats">
          <StatCard title="Số buổi có mặt" icon="check" tone="green" value={summary.present ?? "—"} />
          <StatCard title="Số buổi vắng" icon="calendar" tone="amber" value={summary.absent ?? "—"} />
        </div>

        <div className="card sv3-history">
          <DataTable
            data={summary.rows}
            rowKey={(row) => `${row.phancongId}:${row.ngay}:${row.buoiHoc}`}
            emptyText="Chưa có lịch sử điểm danh"
            columns={[
              { key: "ngay", title: "Ngày học", render: (row) => row.ngay.split("-").reverse().join("/") },
              { key: "tenMon", title: "Môn học", render: (row) => row.tenMon || "—" },
              { key: "buoiHoc", title: "Buổi", render: (row) => row.buoiHoc === "SANG" ? "Sáng" : "Chiều" },
              {
                key: "trangThai",
                title: "Trạng thái",
                render: (r) => {
                  const { text, tone } = STATUS_LABEL[r.trangThai];
                  return <Badge tone={tone}>{text}</Badge>;
                },
              },
            ]}
          />
        </div>
      </>}
    </div>
  );
}
