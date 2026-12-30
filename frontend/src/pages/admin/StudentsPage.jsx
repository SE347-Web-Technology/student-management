// [SV1] Quản lý hồ sơ học sinh: Danh sách, Tìm kiếm, Thêm mới, Chỉnh sửa, Xem chi tiết, Xóa (A02 - A05)
import { useEffect, useMemo, useState } from "react";
import { DataTable, InputField, Modal, SelectField, Toast } from "../../components/index.js";
import { studentService } from "../../services/studentService.js";
import { catalogService } from "../../services/catalogService.js";
import { isValidEmail, isValidStudentAge } from "../../utils/validators.js";
import "./StudentsPage.css";

const EMPTY_FORM = {
  hoTen: "",
  ngaySinh: "2011-01-01",
  gioiTinh: "NAM",
  diaChi: "",
  tenPhuHuynh: "",
  quanHePhuHuynh: "Cha",
  sdtPhuHuynh: "",
  email: "",
  lopId: "",
};

function formatStudentCode(id) {
  return `HS${String(id).padStart(3, "0")}`;
}

function formatDateVN(isoDate) {
  if (!isoDate) return "—";
  const parts = String(isoDate).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getInitials(fullName = "") {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "HS";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function renderGenderBadge(gioiTinh) {
  if (gioiTinh === "NU") {
    return <span className="gender-badge gender-nu">Nữ</span>;
  }
  if (gioiTinh === "KHAC") {
    return <span className="gender-badge gender-khac">Khác</span>;
  }
  return <span className="gender-badge gender-nam">Nam</span>;
}

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [filterLopId, setFilterLopId] = useState("");
  const [sortOrder, setSortOrder] = useState("id_asc");

  const [modalMode, setModalMode] = useState(null); // "create" | "edit" | "view" | null
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState({ message: "", type: "success" });

  const loadData = async () => {
    const [stus, clss] = await Promise.all([
      studentService.getAll({ keyword, lopId: filterLopId }),
      catalogService.getClasses(),
    ]);
    setStudents(stus);
    setClasses(clss);
  };

  useEffect(() => {
    loadData();
  }, [keyword, filterLopId]);

  const sortedStudents = useMemo(() => {
    const list = [...students];
    if (sortOrder === "id_asc") {
      list.sort((a, b) => Number(a.id) - Number(b.id));
    } else if (sortOrder === "id_desc") {
      list.sort((a, b) => Number(b.id) - Number(a.id));
    } else if (sortOrder === "name_asc") {
      list.sort((a, b) => a.hoTen.localeCompare(b.hoTen, "vi"));
    }
    return list;
  }, [students, sortOrder]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setModalMode("create");
  };

  const openEdit = (stu) => {
    setSelectedStudent(stu);
    setForm({
      hoTen: stu.hoTen || "",
      ngaySinh: stu.ngaySinh || "2011-01-01",
      gioiTinh: stu.gioiTinh || "NAM",
      diaChi: stu.diaChi || "",
      tenPhuHuynh: stu.tenPhuHuynh || "",
      quanHePhuHuynh: stu.quanHePhuHuynh || "Cha",
      sdtPhuHuynh: stu.sdtPhuHuynh || "",
      email: stu.email || "",
      lopId: stu.lopId || "",
    });
    setErrors({});
    setModalMode("edit");
  };

  const openView = (stu) => {
    setSelectedStudent(stu);
    setModalMode("view");
  };

  const validate = () => {
    const nextErr = {};
    if (!form.hoTen.trim()) nextErr.hoTen = "Vui lòng nhập họ tên học sinh.";
    if (!isValidStudentAge(form.ngaySinh)) {
      nextErr.ngaySinh = "Độ tuổi học sinh phải trong khoảng 15–20 tuổi.";
    }
    if (!isValidEmail(form.email)) nextErr.email = "Định dạng email không hợp lệ.";
    if (form.sdtPhuHuynh.trim() && !/^[0-9\s]{9,12}$/.test(form.sdtPhuHuynh.trim())) {
      nextErr.sdtPhuHuynh = "Số điện thoại phải gồm 9–11 chữ số.";
    }
    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (modalMode === "create") {
      await studentService.create(form);
      setToast({ message: "Đã tiếp nhận hồ sơ học sinh mới.", type: "success" });
    } else if (modalMode === "edit" && selectedStudent) {
      await studentService.update(selectedStudent.id, form);
      setToast({ message: "Đã cập nhật hồ sơ học sinh.", type: "success" });
    }
    setModalMode(null);
    loadData();
  };

  const handleDelete = async (stu) => {
    if (!window.confirm(`Xác nhận xóa hồ sơ học sinh "${stu.hoTen}"?`)) return;
    await studentService.remove(stu.id);
    setToast({ message: `Đã xóa hồ sơ ${stu.hoTen}.`, type: "warning" });
    loadData();
  };

  return (
    <div className="students-page">
      <div className="students-header">
        <div>
          <h1 className="students-title">Quản lý hồ sơ học sinh (A02–A05)</h1>
          <p className="students-subtitle">
            Danh sách, tìm kiếm, tiếp nhận, xem chi tiết và chỉnh sửa hồ sơ học sinh
          </p>
        </div>
        <button type="button" className="students-add-btn" onClick={openCreate}>
          + Tiếp nhận học sinh
        </button>
      </div>

      <Toast message={toast.message} type={toast.type} />

      <div className="students-card">
        <div className="students-toolbar">
          <div className="students-filters">
            <div className="students-search-wrap">
              <span className="students-search-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </span>
              <input
                className="students-search-input"
                placeholder="Tìm theo tên, mã HS hoặc lớp..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>

            <select
              className="students-select"
              value={filterLopId}
              onChange={(e) => setFilterLopId(e.target.value)}
              aria-label="Lọc theo lớp"
            >
              <option value="">Tất cả các lớp</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.tenLop}
                </option>
              ))}
            </select>

            <select
              className="students-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sắp xếp danh sách"
            >
              <option value="id_asc">Mã HS tăng dần</option>
              <option value="id_desc">Mới thêm gần nhất</option>
              <option value="name_asc">Tên A → Z</option>
            </select>
          </div>

          <span className="students-count">
            Hiển thị {sortedStudents.length} học sinh
          </span>
        </div>

        <DataTable
          data={sortedStudents}
          emptyText="Không tìm thấy hồ sơ học sinh phù hợp."
          columns={[
            {
              key: "id",
              title: "Mã HS",
              render: (r) => <span className="student-code">{formatStudentCode(r.id)}</span>,
            },
            {
              key: "hoTen",
              title: "Họ và tên",
              render: (r) => <span className="student-name">{r.hoTen}</span>,
            },
            {
              key: "ngaySinh",
              title: "Ngày sinh",
              render: (r) => formatDateVN(r.ngaySinh),
            },
            {
              key: "gioiTinh",
              title: "Giới tính",
              render: (r) => renderGenderBadge(r.gioiTinh),
            },
            {
              key: "tenLop",
              title: "Lớp",
              render: (r) => (
                <span className={`class-pill ${r.lopId ? "" : "class-pill-empty"}`}>
                  {r.tenLop}
                </span>
              ),
            },
            { key: "tenPhuHuynh", title: "Phụ huynh" },
            { key: "sdtPhuHuynh", title: "SĐT liên hệ" },
            {
              key: "actions",
              title: "Thao tác",
              render: (r) => (
                <div className="student-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openView(r)}
                  >
                    Xem
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm action-btn-edit"
                    onClick={() => openEdit(r)}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm action-btn-delete"
                    onClick={() => handleDelete(r)}
                  >
                    Xóa
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal
        isOpen={modalMode === "create" || modalMode === "edit"}
        title={
          modalMode === "create"
            ? "Tiếp nhận hồ sơ học sinh mới (A03)"
            : "Chỉnh sửa hồ sơ học sinh (A05)"
        }
        onClose={() => setModalMode(null)}
        maxWidth="680px"
      >
        <form onSubmit={handleSave} noValidate>
          <div className="grid-2">
            <InputField
              label="Họ và tên *"
              placeholder="Ví dụ: Nguyễn Văn An"
              value={form.hoTen}
              error={errors.hoTen}
              onChange={(e) => setForm({ ...form, hoTen: e.target.value })}
            />
            <InputField
              label="Ngày sinh *"
              type="date"
              value={form.ngaySinh}
              error={errors.ngaySinh}
              onChange={(e) => setForm({ ...form, ngaySinh: e.target.value })}
            />
            <SelectField
              label="Giới tính"
              value={form.gioiTinh}
              onChange={(e) => setForm({ ...form, gioiTinh: e.target.value })}
              options={[
                { value: "NAM", label: "Nam" },
                { value: "NU", label: "Nữ" },
                { value: "KHAC", label: "Khác" },
              ]}
            />
            <SelectField
              label="Xếp vào lớp"
              value={form.lopId}
              onChange={(e) => setForm({ ...form, lopId: e.target.value })}
              options={[
                { value: "", label: "-- Chưa xếp lớp --" },
                ...classes.map((c) => ({ value: c.id, label: `Lớp ${c.tenLop}` })),
              ]}
            />
            <InputField
              label="Email liên hệ"
              type="email"
              placeholder="hocsinh@thpt.edu.vn"
              value={form.email}
              error={errors.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <InputField
              label="Địa chỉ"
              placeholder="Số nhà, đường, quận/huyện..."
              value={form.diaChi}
              onChange={(e) => setForm({ ...form, diaChi: e.target.value })}
            />
            <InputField
              label="Họ tên phụ huynh"
              placeholder="Họ tên cha/mẹ hoặc người giám hộ"
              value={form.tenPhuHuynh}
              onChange={(e) => setForm({ ...form, tenPhuHuynh: e.target.value })}
            />
            <InputField
              label="SĐT phụ huynh"
              placeholder="0901234567"
              value={form.sdtPhuHuynh}
              error={errors.sdtPhuHuynh}
              onChange={(e) => setForm({ ...form, sdtPhuHuynh: e.target.value })}
            />
          </div>
          <div className="modal-footer-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setModalMode(null)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu hồ sơ
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalMode === "view" && Boolean(selectedStudent)}
        title="Chi tiết hồ sơ học sinh (A04)"
        onClose={() => setModalMode(null)}
        maxWidth="560px"
      >
        {selectedStudent && (
          <div className="student-detail">
            <div className="student-profile-banner">
              <div className="student-avatar" aria-hidden="true">
                {getInitials(selectedStudent.hoTen)}
              </div>
              <div>
                <div className="student-profile-name">{selectedStudent.hoTen}</div>
                <div className="student-profile-meta">
                  Mã HS: #{formatStudentCode(selectedStudent.id)} • {selectedStudent.tenLop} • Năm học 2026–2027
                </div>
              </div>
            </div>

            <div className="student-detail-list">
              <div className="student-detail-row">
                <span className="student-detail-label">Ngày sinh</span>
                <span className="student-detail-value">
                  {formatDateVN(selectedStudent.ngaySinh)}
                </span>
              </div>
              <div className="student-detail-row">
                <span className="student-detail-label">Giới tính</span>
                <span className="student-detail-value">
                  {renderGenderBadge(selectedStudent.gioiTinh)}
                </span>
              </div>
              <div className="student-detail-row">
                <span className="student-detail-label">Email liên hệ</span>
                <span className="student-detail-value">
                  {selectedStudent.email || "—"}
                </span>
              </div>
              <div className="student-detail-row">
                <span className="student-detail-label">Địa chỉ thường trú</span>
                <span className="student-detail-value">
                  {selectedStudent.diaChi || "—"}
                </span>
              </div>
              <div className="student-detail-row">
                <span className="student-detail-label">Phụ huynh</span>
                <span className="student-detail-value">
                  {selectedStudent.tenPhuHuynh || "—"}
                  {selectedStudent.quanHePhuHuynh ? ` (${selectedStudent.quanHePhuHuynh})` : ""}
                </span>
              </div>
              <div className="student-detail-row">
                <span className="student-detail-label">Số điện thoại phụ huynh</span>
                <span className="student-detail-value">
                  {selectedStudent.sdtPhuHuynh || "—"}
                </span>
              </div>
            </div>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setModalMode(null)}
              >
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openEdit(selectedStudent)}
              >
                Chỉnh sửa hồ sơ
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
