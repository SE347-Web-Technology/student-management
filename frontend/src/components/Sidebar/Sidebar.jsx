import { NavLink } from "react-router-dom";
import Icon from "../Icon/Icon.jsx";
import "../ui.css";

const ICON_COLOR = {
  home: "#60a5fa",
  users: "#a78bfa",
  layers: "#22d3ee",
  book: "#fb923c",
  award: "#4ade80",
  chart: "#f472b6",
  star: "#facc15",
  sliders: "#94a3b8",
  shield: "#818cf8",
};

const MENU_BY_ROLE = {
  GIAO_VU: [
    {
      title: "Tổng quan",
      items: [{ to: "/admin/dashboard", label: "Trang chủ Giáo vụ", code: "A01", icon: "home" }],
    },
    {
      title: "Nghiệp vụ",
      items: [
        { to: "/admin/students", label: "Quản lý học sinh", code: "A02–A05", icon: "users" },
        { to: "/admin/classes", label: "Lớp học & Xếp lớp", code: "A06–A08", icon: "layers" },
        { to: "/admin/subjects", label: "Môn học & Phân công", code: "A09", icon: "book" },
        { to: "/admin/grades", label: "Tra cứu điểm trường", code: "A10", icon: "award" },
        { to: "/admin/reports", label: "Báo cáo tổng kết", code: "A11–A13", icon: "chart" },
        { to: "/admin/discipline", label: "Kỷ luật – Khen thưởng", code: "A16", icon: "star" },
      ],
    },
    {
      title: "Hệ thống",
      items: [
        { to: "/admin/settings", label: "Quy định học vụ", code: "A14", icon: "sliders" },
        { to: "/admin/accounts", label: "Quản lý tài khoản", code: "A15", icon: "shield" },
      ],
    },
  ],
  GIAO_VIEN: [
    {
      title: "Tổng quan",
      items: [{ to: "/teacher/dashboard", label: "Trang chủ Giáo viên", code: "T01", icon: "home" }],
    },
    {
      title: "Giảng dạy",
      items: [
        { to: "/teacher/grades", label: "Nhập & Tra cứu điểm", code: "T02–T03", icon: "award" },
        { to: "/teacher/attendance", label: "Điểm danh theo buổi", code: "T04", icon: "users" },
        { to: "/teacher/discipline", label: "Kỷ luật – Khen thưởng", code: "T05", icon: "star" },
      ],
    },
  ],
  PHU_HUYNH: [
    {
      title: "Tổng quan",
      items: [{ to: "/student/dashboard", label: "Trang chủ Cá nhân", code: "P01", icon: "home" }],
    },
    {
      title: "Theo dõi học tập",
      items: [
        { to: "/student/grades", label: "Bảng điểm học tập", code: "P02", icon: "award" },
        { to: "/student/attendance", label: "Lịch sử điểm danh", code: "P03", icon: "chart" },
        { to: "/student/discipline", label: "Kỷ luật – Khen thưởng", code: "P04", icon: "star" },
      ],
    },
  ],
};

function iconStyle(icon) {
  const color = ICON_COLOR[icon] || "#94a3b8";
  return { color, background: `${color}29` };
}

export default function Sidebar({ role, isOpen, onClose, yearLabel = "Năm học 2026–2027", semesterLabel = "HK1" }) {
  const groups = MENU_BY_ROLE[role] || [];

  return (
    <aside className={`main-layout-sidebar ui-sidebar ${isOpen ? "open" : ""}`}>
      <nav className="ui-sidebar-groups" aria-label="Điều hướng chức năng">
        {groups.map((group) => (
          <div key={group.title} className="ui-sidebar-group">
            <div className="ui-sidebar-group-title">{group.title}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) => `ui-sidebar-item ${isActive ? "active" : ""}`}
              >
                <span className="ui-sidebar-icon" style={iconStyle(item.icon)}>
                  <Icon name={item.icon} size={16} />
                </span>
                <span className="ui-sidebar-label">{item.label}</span>
                <span className="ui-sidebar-code">{item.code}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="ui-sidebar-year">
        <strong>{yearLabel}</strong>
        <span>Học kỳ đang diễn ra: {semesterLabel}</span>
      </div>
    </aside>
  );
}
