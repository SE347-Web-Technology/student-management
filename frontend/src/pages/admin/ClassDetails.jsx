import { useEffect, useRef, useState } from "react";
import { Badge, Button, DataTable, Modal, SelectField, Tabs } from "../../components/index.js";
import { catalogService } from "../../services/catalogService.js";
import EnrollmentPanel from "./EnrollmentPanel.jsx";
import { classData } from "./classData.js";

const semesters = [1, 2].map((value) => ({ value, label: `Học kỳ ${value}` }));

function MemberList({ members, full, onEnroll }) {
  return (
    <>
      <div className="class-detail-toolbar">
        <h4>Danh sách học sinh ({members.length})</h4>
        <Button size="sm" icon="plus" disabled={full} onClick={onEnroll}>
          {full ? "Đã đủ sĩ số" : "Xếp học sinh"}
        </Button>
      </div>
      <DataTable data={members} pageSize={members.length > 10 ? 10 : undefined} unit="học sinh" emptyText="Lớp chưa có học sinh."
        columns={[
          { key: "id", title: "Mã HS", render: (row) => `#${row.id}` },
          { key: "hoTen", title: "Họ và tên" },
          { key: "ngaySinh", title: "Ngày sinh", render: (row) => row.ngaySinh?.slice(0, 10).split("-").reverse().join("/") || "—" },
          { key: "tenPhuHuynh", title: "Phụ huynh", render: (row) => row.tenPhuHuynh || "—" },
          { key: "sdtPhuHuynh", title: "Điện thoại", render: (row) => row.sdtPhuHuynh || "—" },
        ]} />
    </>
  );
}

function TeachingAssignments({ item, teachers, saving, setSaving }) {
  const [rows, setRows] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState(null);
  const pending = useRef(false);
  const submitted = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setError("");
      setRows(null);
      try {
        const [assignments, courses] = await Promise.all([
          catalogService.getAssignments(), catalogService.getSubjects(),
        ]).then((values) => values.map(classData));
        if (!active) return;
        if (!Array.isArray(assignments) || !Array.isArray(courses)) {
          throw new Error("Dữ liệu phân công không hợp lệ.");
        }
        setSubjects(courses.filter((s) => Number(s.khoiApDung) === Number(item.khoi)));
        const filtered = assignments.filter((a) => Number(a.lopId) === Number(item.id))
          .sort((a, b) => a.hocky - b.hocky);
        if (submitted.current) {
          const { monhocId, giaovienId, hocky } = submitted.current;
          const confirmed = filtered.some((a) => Number(a.monhocId) === monhocId &&
            Number(a.giaovienId) === giaovienId && Number(a.hocky) === hocky);
          if (!confirmed) throw new Error("Chưa tìm thấy phân công vừa lưu. Hãy tải lại danh sách.");
          submitted.current = null;
          setMessage("Đã lưu phân công giảng dạy.");
        }
        setRows(filtered);
      } catch (err) {
        if (active) setError(err.message || "Không tải được phân công.");
      }
    }
    queueMicrotask(() => { if (active) load(); });
    return () => { active = false; };
  }, [item.id, item.khoi, revision]);

  const available = draft && rows ? subjects.filter((s) => !rows.some((a) =>
    Number(a.monhocId) === Number(s.id) && Number(a.hocky) === draft.hocky
  )) : [];

  async function save(event) {
    event.preventDefault();
    if (pending.current || saving || !available.some((s) => Number(s.id) === draft.monhocId) || !draft.giaovienId) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await catalogService.createAssignment({ ...draft, lopId: item.id });
      if (result === false || result?.success === false) throw new Error(result?.message || "Không lưu được phân công.");
      submitted.current = draft;
      setRows(null);
      setDraft(null);
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err.message || "Không lưu được phân công.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <div className="class-detail-toolbar">
        <h4>Phân công giảng dạy</h4>
        {rows && !draft && <Button size="sm" icon="plus" onClick={() => {
          setMessage("");
          setDraft({ hocky: 1, monhocId: "", giaovienId: "" });
        }}>Thêm phân công</Button>}
      </div>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error} {!rows && (
        <Button variant="outline" size="sm" onClick={() => setRevision((value) => value + 1)}>Thử lại</Button>
      )}</p>}
      {draft && (
        <form className="class-teaching-form" onSubmit={save}>
          <SelectField compact label="Học kỳ" options={semesters} disabled={saving} value={draft.hocky}
            onChange={(e) => setDraft({ ...draft, hocky: Number(e.target.value), monhocId: "" })} />
          <SelectField compact label="Môn học" required disabled={saving || !available.length} value={draft.monhocId}
            onChange={(e) => setDraft({ ...draft, monhocId: Number(e.target.value) })}
            options={[{ value: "", label: "Chọn môn học" }, ...available.map((s) => ({ value: s.id, label: s.tenMon }))]} />
          <SelectField compact label="Giáo viên" required disabled={saving} value={draft.giaovienId}
            onChange={(e) => setDraft({ ...draft, giaovienId: Number(e.target.value) })}
            options={[{ value: "", label: "Chọn giáo viên" }, ...teachers.map((t) => ({ value: t.id, label: t.hoTen }))]} />
          {!available.length && <p role="status">{subjects.length
            ? "Tất cả môn của khối đã được phân công trong học kỳ này."
            : `Chưa có môn học cho khối ${item.khoi}.`}</p>}
          <div className="classes-modal-actions">
            <Button variant="outline" disabled={saving} onClick={() => { setDraft(null); setError(""); }}>Hủy</Button>
            <Button type="submit" disabled={saving || !draft.monhocId || !draft.giaovienId}>
              {saving ? "Đang lưu…" : "Lưu phân công"}
            </Button>
          </div>
        </form>
      )}
      {rows ? (
        <DataTable data={rows} emptyText="Lớp chưa có phân công giảng dạy." columns={[
          { key: "hocky", title: "Học kỳ", render: (row) => (
            <Badge tone={Number(row.hocky) === 1 ? "blue" : "green"}>Học kỳ {row.hocky}</Badge>
          ) },
          { key: "tenMon", title: "Môn học", render: (row) => row.tenMon ||
            subjects.find((s) => Number(s.id) === Number(row.monhocId))?.tenMon || "—" },
          { key: "tenGiaovien", title: "Giáo viên", render: (row) => row.tenGiaovien ||
            teachers.find((t) => Number(t.id) === Number(row.giaovienId))?.hoTen || "—" },
        ]} />
      ) : !error && <p role="status">Đang tải phân công…</p>}
    </>
  );
}

export default function ClassDetails({ item, members, teachers, capacity, students, classes, startEnrollment, onVerify, onClose }) {
  const [enrolling, setEnrolling] = useState(startEnrollment);
  const [tab, setTab] = useState("members");
  const [saving, setSaving] = useState(false);
  const size = item.siSo;
  return (
    <Modal isOpen title={`${enrolling ? "Xếp học sinh vào" : "Chi tiết"} lớp ${item.tenLop}`} maxWidth={enrolling ? "1200px" : "820px"}
      subtitle={`Khối ${item.khoi} · Năm học ${item.tenNamhoc || "chưa xác định"}`}
      onClose={saving ? undefined : onClose}>
      {enrolling ? (
        <EnrollmentPanel item={item} members={members} students={students} classes={classes} capacity={capacity}
          saving={saving} setSaving={setSaving} onVerify={onVerify} onCancel={() => setEnrolling(false)} />
      ) : (
        <div className="class-detail">
          <dl className="class-detail-info">
            <div><dt>Giáo viên chủ nhiệm</dt><dd>{item.tenGvcn || "Chưa phân công"}</dd></div>
            <div><dt>Sĩ số</dt><dd>{size}/{capacity} học sinh</dd></div>
            <div><dt>Chỗ còn trống</dt><dd>{Math.max(0, capacity - size)}</dd></div>
          </dl>
          <Tabs value={tab} onChange={(next) => { if (!saving) setTab(next); }}
            items={[{ value: "members", label: "Học sinh" }, { value: "teaching", label: "Phân công" }]} />
          {tab === "members"
            ? <MemberList members={members} full={size >= capacity} onEnroll={() => setEnrolling(true)} />
            : <TeachingAssignments item={item} teachers={teachers} saving={saving} setSaving={setSaving} />}
        </div>
      )}
    </Modal>
  );
}
