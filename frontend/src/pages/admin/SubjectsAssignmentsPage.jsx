// [SV1] Quản lý môn học và phân công giảng dạy (A09)
import { useEffect, useMemo, useState } from "react";
import { DataTable, InputField, Modal, SelectField, Toast } from "../../components/index.js";
import { catalogService } from "../../services/catalogService.js";
import "./SubjectsAssignmentsPage.css";

function formatSubjectCode(id) {
  return `MH${String(id).padStart(2, "0")}`;
}

export default function SubjectsAssignmentsPage() {
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [termFilter, setTermFilter] = useState("");

  const [openSubjModal, setOpenSubjModal] = useState(false);
  const [subjForm, setSubjForm] = useState({ tenMon: "", khoiApDung: 10 });

  const [openAssignModal, setOpenAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    lopId: 1,
    monhocId: 1,
    giaovienId: 1,
    hocky: 1,
  });
  const [toast, setToast] = useState({ message: "", type: "success" });

  const loadData = async () => {
    const [subjs, asgs, clss, tchs] = await Promise.all([
      catalogService.getSubjects(),
      catalogService.getAssignments(),
      catalogService.getClasses(),
      catalogService.getTeachers(),
    ]);
    setSubjects(subjs);
    setAssignments(asgs);
    setClasses(clss);
    setTeachers(tchs);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredAssignments = useMemo(() => {
    if (!termFilter) return assignments;
    return assignments.filter((a) => String(a.hocky) === String(termFilter));
  }, [assignments, termFilter]);

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!subjForm.tenMon.trim()) {
      setToast({ message: "Vui lòng nhập tên môn học.", type: "danger" });
      return;
    }
    await catalogService.createSubject({
      ...subjForm,
      tenMon: subjForm.tenMon.trim(),
    });
    setOpenSubjModal(false);
    setSubjForm({ tenMon: "", khoiApDung: 10 });
    setToast({ message: "Đã thêm môn học mới.", type: "success" });
    loadData();
  };

  const handleAddAssignment = async (e) => {
    e.preventDefault();
    try {
      await catalogService.createAssignment(assignForm);
      setOpenAssignModal(false);
      setToast({ message: "Đã phân công giảng dạy thành công.", type: "success" });
      loadData();
    } catch (err) {
      setToast({ message: err.message, type: "danger" });
    }
  };

  return (
    <div className="subjects-page">
      <div className="subjects-header">
        <div>
          <h1 className="subjects-title">Quản lý môn học &amp; Phân công giảng dạy (A09)</h1>
          <p className="subjects-subtitle">
            Khai báo danh mục môn học và gán giáo viên bộ môn theo lớp / học kỳ
          </p>
        </div>
        <div className="subjects-header-actions">
          <button
            type="button"
            className="subjects-btn-outline"
            onClick={() => setOpenSubjModal(true)}
          >
            + Thêm môn học
          </button>
          <button
            type="button"
            className="subjects-btn-primary"
            onClick={() => setOpenAssignModal(true)}
          >
            + Tạo phân công
          </button>
        </div>
      </div>

      <Toast message={toast.message} type={toast.type} />

      <section className="subjects-card" aria-label="Danh sách phân công giảng dạy">
        <div className="subjects-card-header">
          <h2 className="subjects-card-title">Danh sách phân công giảng dạy</h2>
          <div className="subjects-filter-group" role="tablist" aria-label="Lọc theo học kỳ">
            {[
              { value: "", label: `Tất cả (${assignments.length})` },
              { value: "1", label: "Học kỳ 1" },
              { value: "2", label: "Học kỳ 2" },
            ].map((tab) => (
              <button
                key={tab.value || "all"}
                type="button"
                role="tab"
                aria-selected={termFilter === tab.value}
                className={`term-pill ${termFilter === tab.value ? "active" : ""}`}
                onClick={() => setTermFilter(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          data={filteredAssignments}
          emptyText="Chưa có phân công giảng dạy cho học kỳ này."
          columns={[
            {
              key: "tenLop",
              title: "Lớp",
              render: (r) => <span className="subject-class-cell">{r.tenLop}</span>,
            },
            {
              key: "tenMon",
              title: "Môn học",
              render: (r) => <span className="subject-name-cell">{r.tenMon}</span>,
            },
            { key: "tenGiaovien", title: "Giáo viên phụ trách" },
            {
              key: "hocky",
              title: "Học kỳ",
              render: (r) => (
                <span className={`badge ${Number(r.hocky) === 2 ? "badge-success" : ""}`}>
                  HK {r.hocky}
                </span>
              ),
            },
          ]}
        />
      </section>

      <section className="subjects-card" aria-label="Danh mục môn học">
        <div className="subjects-card-header">
          <h2 className="subjects-card-title">Danh mục môn học</h2>
          <span className="subjects-count-text">Tổng cộng {subjects.length} môn học</span>
        </div>

        <DataTable
          data={subjects}
          emptyText="Chưa có môn học nào."
          columns={[
            {
              key: "id",
              title: "Mã môn",
              render: (r) => <span className="subject-code-cell">{formatSubjectCode(r.id)}</span>,
            },
            {
              key: "tenMon",
              title: "Tên môn học",
              render: (r) => <span className="subject-name-cell">{r.tenMon}</span>,
            },
            {
              key: "khoiApDung",
              title: "Khối áp dụng",
              render: (r) => <span className="badge">Khối {r.khoiApDung}</span>,
            },
          ]}
        />
      </section>

      <Modal
        isOpen={openSubjModal}
        title="Thêm môn học mới (A09)"
        onClose={() => setOpenSubjModal(false)}
        maxWidth="460px"
      >
        <form onSubmit={handleAddSubject}>
          <InputField
            label="Tên môn học *"
            placeholder="Ví dụ: Tin học, Sinh học..."
            value={subjForm.tenMon}
            onChange={(e) => setSubjForm({ ...subjForm, tenMon: e.target.value })}
            required
          />
          <SelectField
            label="Khối áp dụng"
            value={subjForm.khoiApDung}
            onChange={(e) => setSubjForm({ ...subjForm, khoiApDung: Number(e.target.value) })}
            options={[
              { value: 10, label: "Khối 10" },
              { value: 11, label: "Khối 11" },
              { value: 12, label: "Khối 12" },
            ]}
          />
          <div className="subjects-modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setOpenSubjModal(false)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu môn học
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={openAssignModal}
        title="Phân công giảng dạy (A09)"
        onClose={() => setOpenAssignModal(false)}
        maxWidth="480px"
      >
        <form onSubmit={handleAddAssignment}>
          <SelectField
            label="Lớp"
            value={assignForm.lopId}
            onChange={(e) => setAssignForm({ ...assignForm, lopId: Number(e.target.value) })}
            options={classes.map((c) => ({ value: c.id, label: `Lớp ${c.tenLop}` }))}
          />
          <SelectField
            label="Môn học"
            value={assignForm.monhocId}
            onChange={(e) => setAssignForm({ ...assignForm, monhocId: Number(e.target.value) })}
            options={subjects.map((m) => ({
              value: m.id,
              label: `${m.tenMon} (Khối ${m.khoiApDung})`,
            }))}
          />
          <SelectField
            label="Giáo viên"
            value={assignForm.giaovienId}
            onChange={(e) => setAssignForm({ ...assignForm, giaovienId: Number(e.target.value) })}
            options={teachers.map((t) => ({ value: t.id, label: t.hoTen }))}
          />
          <SelectField
            label="Học kỳ"
            value={assignForm.hocky}
            onChange={(e) => setAssignForm({ ...assignForm, hocky: Number(e.target.value) })}
            options={[
              { value: 1, label: "Học kỳ 1" },
              { value: 2, label: "Học kỳ 2" },
            ]}
          />
          <div className="subjects-modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setOpenAssignModal(false)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu phân công
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
