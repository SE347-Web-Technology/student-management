// [SV1] Quản lý lớp học theo khối 10, 11, 12 và xếp học sinh vào lớp (A06 - A08)
import { useEffect, useMemo, useState } from "react";
import { DataTable, InputField, Modal, SelectField, Toast } from "../../components/index.js";
import { catalogService } from "../../services/catalogService.js";
import { studentService } from "../../services/studentService.js";
import "./ClassesPage.css";

const MAX_CLASS_SIZE = 40;

export default function ClassesPage() {
  const [allClasses, setAllClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [khoiFilter, setKhoiFilter] = useState("");

  const [openCreate, setOpenCreate] = useState(false);
  const [classForm, setClassForm] = useState({ tenLop: "", khoi: 10, gvcnId: "" });

  const [assignClass, setAssignClass] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const loadData = async () => {
    const [clss, tchs, stus] = await Promise.all([
      catalogService.getClasses(),
      catalogService.getTeachers(),
      studentService.getAll(),
    ]);
    setAllClasses(clss);
    setTeachers(tchs);
    setStudents(stus);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredClasses = useMemo(() => {
    if (!khoiFilter) return allClasses;
    return allClasses.filter((c) => String(c.khoi) === String(khoiFilter));
  }, [allClasses, khoiFilter]);

  const gradeCounts = useMemo(() => {
    return {
      all: allClasses.length,
      10: allClasses.filter((c) => Number(c.khoi) === 10).length,
      11: allClasses.filter((c) => Number(c.khoi) === 11).length,
      12: allClasses.filter((c) => Number(c.khoi) === 12).length,
    };
  }, [allClasses]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!classForm.tenLop.trim()) {
      setToast({ message: "Vui lòng nhập tên lớp học.", type: "danger" });
      return;
    }
    try {
      await catalogService.createClass({
        ...classForm,
        tenLop: classForm.tenLop.trim(),
      });
      setOpenCreate(false);
      setClassForm({ tenLop: "", khoi: 10, gvcnId: "" });
      setToast({ message: "Đã tạo lớp học mới.", type: "success" });
      loadData();
    } catch (err) {
      setToast({ message: err.message, type: "danger" });
    }
  };

  const handleAssignStudent = async (e) => {
    e.preventDefault();
    if (!assignClass || !selectedStudentId) return;
    try {
      await catalogService.assignStudentToClass(assignClass.id, selectedStudentId);
      setAssignClass(null);
      setSelectedStudentId("");
      setToast({ message: `Đã xếp học sinh vào lớp ${assignClass.tenLop}.`, type: "success" });
      loadData();
    } catch (err) {
      setToast({ message: err.message, type: "danger" });
    }
  };

  const renderCapacity = (siSo = 0) => {
    const pct = Math.min(100, Math.round((siSo / MAX_CLASS_SIZE) * 100));
    const status =
      siSo >= MAX_CLASS_SIZE ? "full" : siSo >= MAX_CLASS_SIZE - 1 ? "warn" : "normal";

    return (
      <div className="class-capacity-cell">
        <div className="class-capacity-track" aria-hidden="true">
          <div className={`class-capacity-fill ${status}`} style={{ width: `${pct}%` }} />
        </div>
        <span className={`class-capacity-text ${status}`}>
          {siSo}/{MAX_CLASS_SIZE}
        </span>
      </div>
    );
  };

  return (
    <div className="classes-page">
      <div className="classes-header">
        <div>
          <h1 className="classes-title">Quản lý lớp học và xếp lớp (A06–A08)</h1>
          <p className="classes-subtitle">
            Danh sách lớp theo khối 10, 11, 12, sĩ số (tối đa {MAX_CLASS_SIZE} HS) và phân công giáo viên chủ nhiệm
          </p>
        </div>
        <button
          type="button"
          className="classes-add-btn"
          onClick={() => setOpenCreate(true)}
        >
          + Tạo lớp mới
        </button>
      </div>

      <Toast message={toast.message} type={toast.type} />

      <div className="classes-card">
        <div className="grade-pills" role="tablist" aria-label="Lọc theo khối">
          {[
            { value: "", label: `Tất cả khối (${gradeCounts.all})` },
            { value: "10", label: `Khối 10 (${gradeCounts[10]})` },
            { value: "11", label: `Khối 11 (${gradeCounts[11]})` },
            { value: "12", label: `Khối 12 (${gradeCounts[12]})` },
          ].map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              role="tab"
              aria-selected={khoiFilter === tab.value}
              className={`grade-pill ${khoiFilter === tab.value ? "active" : ""}`}
              onClick={() => setKhoiFilter(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <DataTable
          data={filteredClasses}
          emptyText="Chưa có lớp học nào thuộc khối này."
          columns={[
            {
              key: "tenLop",
              title: "Tên lớp",
              render: (r) => <span className="class-code-cell">{r.tenLop}</span>,
            },
            {
              key: "khoi",
              title: "Khối",
              render: (r) => <span className="badge">Khối {r.khoi}</span>,
            },
            { key: "tenNamhoc", title: "Năm học" },
            {
              key: "tenGvcn",
              title: "Giáo viên chủ nhiệm",
              render: (r) => r.tenGvcn || "Chưa phân công",
            },
            {
              key: "siSo",
              title: `Sĩ số (tối đa ${MAX_CLASS_SIZE})`,
              render: (r) => renderCapacity(r.siSo),
            },
            {
              key: "actions",
              title: "Thao tác",
              render: (r) => {
                const isFull = Number(r.siSo) >= MAX_CLASS_SIZE;
                return (
                  <button
                    type="button"
                    className="assign-btn"
                    disabled={isFull}
                    onClick={() => {
                      setAssignClass(r);
                      setSelectedStudentId(students[0]?.id ? String(students[0].id) : "");
                    }}
                  >
                    {isFull ? "Đã đủ sĩ số" : "+ Xếp học sinh"}
                  </button>
                );
              },
            },
          ]}
        />
      </div>

      <Modal
        isOpen={openCreate}
        title="Tạo lớp học mới (A06)"
        onClose={() => setOpenCreate(false)}
        maxWidth="480px"
      >
        <form onSubmit={handleCreateClass}>
          <InputField
            label="Tên lớp *"
            placeholder="Ví dụ: 10A2"
            value={classForm.tenLop}
            onChange={(e) => setClassForm({ ...classForm, tenLop: e.target.value })}
            required
          />
          <SelectField
            label="Khối"
            value={classForm.khoi}
            onChange={(e) => setClassForm({ ...classForm, khoi: Number(e.target.value) })}
            options={[
              { value: 10, label: "Khối 10" },
              { value: 11, label: "Khối 11" },
              { value: 12, label: "Khối 12" },
            ]}
          />
          <SelectField
            label="Giáo viên chủ nhiệm"
            value={classForm.gvcnId}
            onChange={(e) => setClassForm({ ...classForm, gvcnId: e.target.value })}
            options={[
              { value: "", label: "-- Chọn sau --" },
              ...teachers.map((t) => ({ value: t.id, label: t.hoTen })),
            ]}
          />
          <div className="classes-modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setOpenCreate(false)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu lớp học
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(assignClass)}
        title={`Xếp học sinh vào lớp ${assignClass?.tenLop || ""} (A08)`}
        onClose={() => setAssignClass(null)}
        maxWidth="480px"
      >
        <form onSubmit={handleAssignStudent}>
          {assignClass && (
            <div className="assign-summary-box">
              <span>Sĩ số hiện tại lớp <strong>{assignClass.tenLop}</strong></span>
              <span className="badge">
                {assignClass.siSo}/{MAX_CLASS_SIZE} học sinh
              </span>
            </div>
          )}
          <SelectField
            label="Chọn học sinh"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            options={students.map((s) => ({
              value: s.id,
              label: `${s.hoTen} (${s.tenLop})`,
            }))}
          />
          <div className="classes-modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setAssignClass(null)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Xác nhận xếp lớp
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
