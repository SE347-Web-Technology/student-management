// [SV1] Quản lý lớp học theo khối 10, 11, 12 và xếp học sinh vào lớp (A06 - A08)
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, DataTable, InputField, Modal, SelectField, Toast } from "../../components/index.js";
import { catalogService } from "../../services/catalogService.js";
import { studentService } from "../../services/studentService.js";
import { classData } from "./classData.js";
import ClassDetails from "./ClassDetails.jsx";
import "./ClassesPage.css";

const DEFAULT_CLASS_SIZE = 40;

export default function ClassesPage() {
  const [allClasses, setAllClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [khoiFilter, setKhoiFilter] = useState("");

  const [detailId, setDetailId] = useState(null);
  const [capacity, setCapacity] = useState(DEFAULT_CLASS_SIZE);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [startEnrollment, setStartEnrollment] = useState(false);
  const detail = allClasses.find((item) => item.id === detailId);

  const creating = useRef(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [classForm, setClassForm] = useState({ tenLop: "", khoi: 10, gvcnId: "" });

  const [toast, setToast] = useState({ message: "", type: "success" });

  function openDetail(item, enroll = false) {
    setStartEnrollment(enroll);
    setDetailId(item.id);
  }

  async function refreshClasses() {
    const [classes, staff, roster, rules] = await Promise.all([
      catalogService.getClasses(),
      catalogService.getTeachers(),
      studentService.getAll(),
      catalogService.getRules(),
    ]).then((values) => values.map(classData));
    if (![classes, staff, roster].every(Array.isArray)) throw new Error("Dữ liệu lớp học không hợp lệ.");
    const counts = new Map();
    for (const student of roster) {
      const id = Number(student.lopId);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    setAllClasses(classes.map((item) => ({
      ...item,
      siSo: Math.max(Number(item.siSo) || 0, counts.get(Number(item.id)) ?? 0),
      tenGvcn: item.tenGvcn || staff.find((t) => Number(t.id) === Number(item.gvcnId))?.hoTen,
    })));
    setTeachers(staff);
    setStudents(roster);
    setCapacity(Number(rules?.siSoToiDa) || DEFAULT_CLASS_SIZE);
    return roster;
  }

  async function loadData() {
    setLoading(true);
    setLoadError("");
    try {
      await refreshClasses();
    } catch (error) {
      setLoadError(error.message || "Không tải được danh sách lớp.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) loadData(); });
    return () => { active = false; };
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
    if (creating.current) return;
    if (!classForm.tenLop.trim()) {
      setToast({ message: "Vui lòng nhập tên lớp học.", type: "danger" });
      return;
    }
    try {
      creating.current = true;
      classData(await catalogService.createClass({
        ...classForm,
        tenLop: classForm.tenLop.trim(),
      }));
      setOpenCreate(false);
      setClassForm({ tenLop: "", khoi: 10, gvcnId: "" });
      setToast({ message: "Đã tạo lớp học mới.", type: "success" });
      loadData();
    } catch (err) {
      setToast({ message: err.message, type: "danger" });
    } finally {
      creating.current = false;
    }
  };

  async function verifyEnrollment(ids) {
    const roster = await refreshClasses();
    const members = new Set(roster.filter((s) => Number(s.lopId) === Number(detail.id)).map((s) => Number(s.id)));
    if (!ids.every((id) => members.has(id))) {
      return false;
    }
    setToast({ message: `Đã xếp ${ids.length} học sinh vào lớp ${detail.tenLop}.`, type: "success" });
    return true;
  }

  const renderCapacity = (siSo = 0) => {
    const pct = Math.min(100, Math.round((siSo / capacity) * 100));
    const status =
      siSo >= capacity ? "full" : siSo >= capacity - 1 ? "warn" : "normal";

    return (
      <div className="class-capacity-cell">
        <div className="class-capacity-track" aria-hidden="true">
          <div className={`class-capacity-fill ${status}`} style={{ width: `${pct}%` }} />
        </div>
        <span className={`class-capacity-text ${status}`}>
          {siSo}/{capacity}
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
            Xem danh sách học sinh, xếp lớp và phân công giảng dạy theo từng lớp.
          </p>
        </div>
        <button
          type="button"
          className="classes-add-btn"
          disabled={loading || !!loadError}
          onClick={() => setOpenCreate(true)}
        >
          + Tạo lớp mới
        </button>
      </div>

      <Toast {...toast} onClose={() => setToast({ message: "" })} />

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

        {loadError ? (
          <div role="alert">{loadError} <Button variant="outline" onClick={loadData}>Thử lại</Button></div>
        ) : loading ? <p role="status">Đang tải danh sách lớp…</p> : (
          <DataTable
            data={filteredClasses}
            emptyText="Chưa có lớp học nào thuộc khối này."
            columns={[
              {
                key: "tenLop",
                title: "Tên lớp",
                render: (r) => <button type="button" className="class-code-cell" onClick={() => openDetail(r)}>{r.tenLop}</button>,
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
                title: `Sĩ số (tối đa ${capacity})`,
                render: (r) => renderCapacity(r.siSo),
              },
              {
                key: "actions",
                title: "Thao tác",
                render: (r) => {
                  const isFull = Number(r.siSo) >= capacity;
                  return (
                    <div className="class-row-actions">
                      <Button size="sm" variant="outline" onClick={() => openDetail(r)}>
                        Chi tiết
                      </Button>
                      <button type="button" className="assign-btn" disabled={isFull} onClick={() => openDetail(r, true)}>
                        {isFull ? "Đã đủ sĩ số" : "+ Xếp học sinh"}
                      </button>
                    </div>
                  );
                },
              },
            ]}
          />
        )}
      </div>

      {detail && !loadError && (
        <ClassDetails key={detail.id} item={detail} capacity={capacity} teachers={teachers}
          members={students.filter((s) => Number(s.lopId) === Number(detail.id))}
          startEnrollment={startEnrollment} students={students} classes={allClasses} onVerify={verifyEnrollment} onClose={() => setDetailId(null)} />
      )}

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
    </div>
  );
}
