import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  InputField,
  Modal,
  SearchInput,
  SelectField,
  StatCard,
  Toast,
} from "../../components/index.js";
import { accountService } from "../../services/accountService.js";
import { authService } from "../../services/authService.js";

const ROLES = {
  GIAO_VU: { label: "Giáo vụ", tone: "purple" },
  GIAO_VIEN: { label: "Giáo viên", tone: "blue" },
  PHU_HUYNH: { label: "HS / Phụ huynh", tone: "pink" },
};
const EMPTY_FORM = { username: "", password: "123", role: "PHU_HUYNH", linkedId: "" };
const cleanName = (n = "") => n.replace(/\(.*?\)/g, "").trim();

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [unlinked, setUnlinked] = useState({ teachers: [], students: [] });
  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [lockTarget, setLockTarget] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "success" });
  const currentUser = authService.getCurrentUser();

  const load = async () => {
    const [accs, targets] = await Promise.all([accountService.getAll(), accountService.getUnlinkedTargets()]);
    setAccounts(accs);
    setUnlinked(targets);
  };

  useEffect(() => {
    load();
  }, []);

  const rows = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return accounts.filter(
      (a) =>
        (!k || a.username.toLowerCase().includes(k) || (a.fullName || "").toLowerCase().includes(k)) &&
        (!roleFilter || a.role === roleFilter) &&
        (!statusFilter || String(a.isActive) === statusFilter)
    );
  }, [accounts, keyword, roleFilter, statusFilter]);

  const count = (fn) => accounts.filter(fn).length;
  const stats = {
    total: accounts.length,
    admin: count((a) => a.role === "GIAO_VU"),
    teacher: count((a) => a.role === "GIAO_VIEN"),
    parent: count((a) => a.role === "PHU_HUYNH"),
    locked: count((a) => !a.isActive),
  };

  const targetOptions =
    form.role === "GIAO_VIEN"
      ? unlinked.teachers.map((t) => ({ value: t.id, label: `GV: ${t.hoTen}` }))
      : form.role === "PHU_HUYNH"
      ? unlinked.students.map((s) => ({ value: s.id, label: `HS: ${s.hoTen}` }))
      : [];
  const needsLink = form.role !== "GIAO_VU";

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setOpenCreate(true);
  };

  const validateForm = () => {
    const e = {};
    if (needsLink && !form.linkedId) e.linkedId = "Vui lòng chọn hồ sơ cần liên kết.";
    if (!form.username.trim()) e.username = "Vui lòng nhập tên đăng nhập.";
    else if (!/^[a-zA-Z0-9_.]{3,30}$/.test(form.username.trim()))
      e.username = "3–30 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới.";
    if (!form.password) e.password = "Vui lòng nhập mật khẩu khởi tạo.";
    else if (form.password.length < 3) e.password = "Mật khẩu tối thiểu 3 ký tự.";
    return e;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = validateForm();
    setFormErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await accountService.create({ ...form, username: form.username.trim() });
      setOpenCreate(false);
      setToast({ message: `Đã cấp tài khoản "${form.username.trim()}" và liên kết hồ sơ thành công.`, type: "success" });
      load();
    } catch (err) {
      setFormErrors({ username: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const toggle = async (acc) => {
    try {
      await accountService.toggleActive(acc.id);
      setToast({
        message: acc.isActive ? `Đã khóa tài khoản "${acc.username}".` : `Đã mở khóa tài khoản "${acc.username}".`,
        type: "success",
      });
      setLockTarget(null);
      load();
    } catch (err) {
      setToast({ message: err.message, type: "danger" });
    }
  };

  const columns = [
    { key: "username", title: "Tên đăng nhập", render: (r) => <span className="text-link">{r.username}</span> },
    { key: "fullName", title: "Họ tên / Hồ sơ liên kết", render: (r) => <span className="text-strong">{cleanName(r.fullName)}</span> },
    { key: "role", title: "Vai trò", render: (r) => <Badge tone={ROLES[r.role]?.tone || "gray"}>{ROLES[r.role]?.label || r.role}</Badge> },
    {
      key: "isActive",
      title: "Trạng thái",
      render: (r) => <Badge tone={r.isActive ? "green" : "red"}>{r.isActive ? "Đang hoạt động" : "Đã khóa"}</Badge>,
    },
    {
      key: "actions",
      title: "Thao tác",
      render: (r) => {
        const isSelf = currentUser && Number(currentUser.id) === Number(r.id);
        if (isSelf) return <span className="text-muted" style={{ fontSize: "0.75rem" }}>Tài khoản của bạn</span>;
        return r.isActive ? (
          <Button size="sm" variant="danger-soft" icon="lock" onClick={() => setLockTarget(r)}>
            Khóa
          </Button>
        ) : (
          <Button size="sm" variant="soft" icon="unlock" onClick={() => toggle(r)}>
            Mở khóa
          </Button>
        );
      },
    },
  ];

  return (
    <div className="ui-stack">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: "", type: "success" })} />

      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Quản lý tài khoản người dùng (A15)</h1>
          <p className="page-subtitle">Cấp tài khoản theo 3 vai trò và liên kết với hồ sơ Giáo viên / Học sinh</p>
        </div>
        <Button icon="plus" onClick={openCreateModal}>
          Cấp tài khoản mới
        </Button>
      </div>

      <div className="grid-stats">
        <StatCard icon="shield" tone="blue" badge="3 vai trò" value={stats.total} title="Tổng tài khoản" subtitle={`Giáo vụ ${stats.admin} • Giáo viên ${stats.teacher} • HS/PH ${stats.parent}`} />
        <StatCard icon="layers" tone="green" value={stats.teacher} title="Tài khoản Giáo viên" subtitle={`${unlinked.teachers.length} hồ sơ GV chưa có tài khoản`} />
        <StatCard icon="users" tone="pink" value={stats.parent} title="Tài khoản HS / Phụ huynh" subtitle={`${unlinked.students.length} hồ sơ HS chưa có tài khoản`} />
        <StatCard icon="lock" tone="amber" badge={stats.locked ? "Cần xem" : undefined} value={stats.locked} title="Tài khoản đã khóa" subtitle="Không thể đăng nhập" />
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={keyword} onChange={setKeyword} placeholder="Tìm theo tên đăng nhập hoặc họ tên..." width={300} />
          <SelectField
            compact
            aria-label="Lọc theo vai trò"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[{ value: "", label: "Tất cả vai trò" }, ...Object.entries(ROLES).map(([v, r]) => ({ value: v, label: r.label }))]}
          />
          <SelectField
            compact
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: "", label: "Tất cả trạng thái" },
              { value: "true", label: "Đang hoạt động" },
              { value: "false", label: "Đã khóa" },
            ]}
          />
          <span className="ui-toolbar-meta">{rows.length} / {accounts.length} tài khoản</span>
        </div>
        <DataTable data={rows} columns={columns} pageSize={8} unit="tài khoản" emptyText="Không tìm thấy tài khoản phù hợp." />
      </div>

      <Modal
        isOpen={openCreate}
        title="Cấp tài khoản người dùng mới (A15)"
        subtitle="Tài khoản Giáo viên / Học sinh phải liên kết với một hồ sơ chưa có tài khoản."
        onClose={() => setOpenCreate(false)}
        maxWidth="560px"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpenCreate(false)} disabled={submitting}>
              Hủy
            </Button>
            <Button type="submit" form="create-account-form" disabled={submitting}>
              {submitting ? "Đang tạo..." : "Tạo và liên kết tài khoản"}
            </Button>
          </>
        }
      >
        <form id="create-account-form" onSubmit={handleCreate} noValidate>
          <SelectField
            label="Vai trò tài khoản"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value, linkedId: "" })}
            options={[
              { value: "PHU_HUYNH", label: "Học sinh / Phụ huynh (PHU_HUYNH)" },
              { value: "GIAO_VIEN", label: "Giáo viên (GIAO_VIEN)" },
              { value: "GIAO_VU", label: "Giáo vụ (GIAO_VU)" },
            ]}
          />
          {needsLink && (
            <SelectField
              label={form.role === "GIAO_VIEN" ? "Liên kết hồ sơ Giáo viên chưa có tài khoản" : "Liên kết hồ sơ Học sinh chưa có tài khoản"}
              value={form.linkedId}
              onChange={(e) => setForm({ ...form, linkedId: e.target.value })}
              error={formErrors.linkedId}
              hint={targetOptions.length === 0 ? "Tất cả hồ sơ đều đã có tài khoản." : undefined}
              options={[{ value: "", label: "-- Chọn hồ sơ liên kết --" }, ...targetOptions]}
            />
          )}
          <div className="ui-form-grid">
            <InputField
              label="Tên đăng nhập *"
              placeholder="Ví dụ: hs03 hoặc gv03"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              error={formErrors.username}
              autoComplete="off"
            />
            <InputField
              label="Mật khẩu khởi tạo *"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={formErrors.password}
              autoComplete="new-password"
            />
          </div>
          <div className="ui-note">Người dùng nên đổi mật khẩu ngay ở lần đăng nhập đầu tiên.</div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(lockTarget)}
        title={`Khóa tài khoản ${lockTarget?.username || ""}?`}
        message={`${cleanName(lockTarget?.fullName)} sẽ không thể đăng nhập cho đến khi được mở khóa lại. Bạn có chắc chắn muốn tiếp tục?`}
        confirmText="Khóa tài khoản"
        onConfirm={() => toggle(lockTarget)}
        onClose={() => setLockTarget(null)}
      />
    </div>
  );
}
