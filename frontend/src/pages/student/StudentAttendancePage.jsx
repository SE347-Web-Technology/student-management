// [SV3] Tra cứu lịch sử điểm danh cá nhân (P03)
import { useState } from "react";
import { Badge, DataTable, SelectField, StatCard } from "../../components/index.js";
import AttendanceCalendar, { STATUS_LABEL } from "./AttendanceCalendar.jsx";
import { ScopedPage, ScopeStatus, useScopedResource } from "./ScopedPage.jsx";
import { loadAttendanceHistory } from "./studentScope.js";

const subjectName = (row) => row.tenMon || "Chưa rõ môn";

export default function StudentAttendancePage() {
  return <ScopedPage role="PHU_HUYNH">{(user) => <StudentAttendance user={user} />}</ScopedPage>;
}

function StudentAttendance({ user }) {
  const result = useScopedResource(user, loadAttendanceHistory);
  const [yearKey, setYear] = useState("");
  const [semester, setSemester] = useState("");
  const [subject, setSubject] = useState("");
  const groups = result.data ?? [];
  const group = groups.find((item) => item.key === yearKey) ?? groups[0];
  const history = group?.rows ?? [];
  const unknown = history.some((row) => !row.hocky);
  const onlySecondTerm = history.length > 0 && history.every((row) => row.hocky === 2);
  const term = semester || (unknown ? "all" : onlySecondTerm ? "2" : "1");
  const termRows = history.filter((row) => term === "all" || String(row.hocky) === term);
  const subjects = [...new Set(termRows.map(subjectName))].sort((a, b) => a.localeCompare(b, "vi"));
  const rows = termRows.filter((row) => !subject || subjectName(row) === subject);
  const present = rows.filter((row) => row.trangThai === "CO_MAT").length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lịch sử điểm danh</h1>
          <p className="page-subtitle">Theo dõi số buổi có mặt và vắng theo học kỳ.</p>
        </div>
      </div>
      {result.status !== "ready" ? <ScopeStatus {...result} /> : <>
        <div className="card sv3-history-filters">
          <SelectField label="Năm học" value={group?.key ?? ""} disabled={!groups.length}
            options={groups.length ? groups.map(({ key, year }) => ({
              value: key, label: year?.tenNamhoc ?? `Chưa rõ · ${key.slice(-4)}`,
            })) : [{ value: "", label: "Chưa có dữ liệu" }]}
            onChange={(event) => { setYear(event.target.value); setSemester(""); setSubject(""); }} />
          <SelectField label="Học kỳ" value={term} disabled={unknown && !history.some((row) => row.hocky)}
            options={[
              ...(unknown ? [{ value: "all", label: "Tất cả học kỳ" }] : []),
              { value: "1", label: "Học kỳ 1" }, { value: "2", label: "Học kỳ 2" },
            ]}
            onChange={(event) => { setSemester(event.target.value); setSubject(""); }} />
          <SelectField label="Môn học" value={subject}
            options={[{ value: "", label: "Tất cả môn" }, ...subjects.map((name) => ({ value: name, label: name }))]}
            onChange={(event) => setSubject(event.target.value)} />
        </div>
        {group && !group.year && <p role="status">Chưa xác định được năm học. Các buổi được nhóm theo năm dương lịch.</p>}
        {unknown && <p role="status">Một số buổi chưa rõ học kỳ và chỉ hiển thị khi chọn tất cả học kỳ.</p>}
        <div className="grid-stats">
          <StatCard title="Số buổi có mặt" icon="check" tone="green" value={present} />
          <StatCard title="Số buổi vắng" icon="calendar" tone="amber" value={rows.length - present} />
        </div>
        {rows.length > 0 && <AttendanceCalendar key={JSON.stringify([group.key, term, subject])}
          rows={rows} year={group.year} present={present} />}

        <div className="card sv3-history">
          <DataTable
            data={rows}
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
