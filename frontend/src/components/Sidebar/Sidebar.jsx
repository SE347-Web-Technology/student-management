// [SV1 & SV2] Thanh điều hướng Sidebar phân nhóm theo 3 vai trò (Dark-Indigo Gradient v3)
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext.jsx";
import "./Sidebar.css";

const ICONS = {
  home: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </svg>
  ),
  students: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  classes: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  subjects: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  ),
  grades: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  reports: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 20V10" />
      <path d="M12 20V4" />
      <path d="M6 20v-6" />
    </svg>
  ),
  discipline: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  settings: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" x2="20" y1="21" y2="21" />
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="3" y2="3" />
      <circle cx="8" cy="3" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="10" cy="21" r="2" />
    </svg>
  ),
  accounts: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
};

const GROUPS_BY_ROLE = {
  GIAO_VU: [
    {
      title: "TỔNG QUAN",
      items: [
        { to: "/admin/dashboard", label: "Trang chủ Giáo vụ", code: "A01", icon: "home", color: "#60A5FA", bg: "rgba(96, 165, 250, 0.18)" },
      ],
    },
    {
      title: "NGHIỆP VỤ",
      items: [
        { to: "/admin/students", label: "Quản lý học sinh", code: "A02–A05", icon: "students", color: "#A78BFA", bg: "rgba(167, 139, 250, 0.18)" },
        { to: "/admin/classes", label: "Lớp học & Xếp lớp", code: "A06–A08", icon: "classes", color: "#22D3EE", bg: "rgba(34, 211, 238, 0.18)" },
        { to: "/admin/subjects", label: "Môn học & Phân công", code: "A09", icon: "subjects", color: "#FB923C", bg: "rgba(251, 146, 60, 0.18)" },
        { to: "/admin/grades", label: "Tra cứu điểm trường", code: "A10", icon: "grades", color: "#4ADE80", bg: "rgba(74, 222, 128, 0.18)" },
        { to: "/admin/reports", label: "Báo cáo tổng kết", code: "A11–A13", icon: "reports", color: "#F472B6", bg: "rgba(244, 114, 182, 0.18)" },
        { to: "/admin/discipline", label: "Kỷ luật – Khen thưởng", code: "A16", icon: "discipline", color: "#FACC15", bg: "rgba(250, 204, 21, 0.18)" },
      ],
    },
    {
      title: "HỆ THỐNG",
      items: [
        { to: "/admin/settings", label: "Quy định học vụ", code: "A14", icon: "settings", color: "#94A3B8", bg: "rgba(148, 163, 184, 0.18)" },
        { to: "/admin/accounts", label: "Quản lý tài khoản", code: "A15", icon: "accounts", color: "#818CF8", bg: "rgba(129, 140, 248, 0.18)" },
      ],
    },
  ],
  GIAO_VIEN: [
    {
      title: "TỔNG QUAN",
      items: [
        { to: "/teacher/dashboard", label: "Trang chủ Giáo viên", code: "T01", icon: "home", color: "#60A5FA", bg: "rgba(96, 165, 250, 0.18)" },
      ],
    },
    {
      title: "GIẢNG DẠY",
      items: [
        { to: "/teacher/grades", label: "Nhập & Tra cứu điểm", code: "T02–T03", icon: "grades", color: "#4ADE80", bg: "rgba(74, 222, 128, 0.18)" },
        { to: "/teacher/attendance", label: "Điểm danh theo buổi", code: "T04", icon: "students", color: "#A78BFA", bg: "rgba(167, 139, 250, 0.18)" },
        { to: "/teacher/discipline", label: "Kỷ luật – Khen thưởng", code: "T05", icon: "discipline", color: "#FACC15", bg: "rgba(250, 204, 21, 0.18)" },
      ],
    },
  ],
  PHU_HUYNH: [
    {
      title: "TỔNG QUAN",
      items: [
        { to: "/student/dashboard", label: "Trang chủ Cá nhân", code: "P01", icon: "home", color: "#60A5FA", bg: "rgba(96, 165, 250, 0.18)" },
      ],
    },
    {
      title: "THEO DÕI HỌC TẬP",
      items: [
        { to: "/student/grades", label: "Bảng điểm học tập", code: "P02", icon: "grades", color: "#4ADE80", bg: "rgba(74, 222, 128, 0.18)" },
        { to: "/student/attendance", label: "Lịch sử điểm danh", code: "P03", icon: "reports", color: "#F472B6", bg: "rgba(244, 114, 182, 0.18)" },
        { to: "/student/discipline", label: "Kỷ luật – Khen thưởng", code: "P04", icon: "discipline", color: "#FACC15", bg: "rgba(250, 204, 21, 0.18)" },
      ],
    },
  ],
};

export default function Sidebar({ role, isOpen, onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const { theme } = useTheme();
  const groups = GROUPS_BY_ROLE[role] || [];

  const yearCardTitle =
    theme === "tet"
      ? "🧧 Chúc Mừng Năm Mới"
      : theme === "winter"
      ? "🎄 Giáng Sinh An Lành"
      : "Năm học 2026–2027";
  const yearCardSub =
    theme === "tet"
      ? "Xuân 2026 • Học kỳ 2"
      : theme === "winter"
      ? "Mùa Đông 2026 • Học kỳ 1"
      : "Học kỳ đang diễn ra: HK1";

  const handleHelp = () => {
    window.alert(
      "Hướng dẫn nhanh EduPortal THPT:\n• Giáo vụ: Quản lý học sinh, lớp học, môn học & phân công.\n• Liên hệ hỗ trợ kỹ thuật: SE347.R11 – Nhóm 05."
    );
  };

  return (
    <aside
      className={`main-layout-sidebar edu-sidebar ${isOpen ? "open" : ""} ${
        collapsed ? "collapsed" : ""
      }`}
      aria-label="Điều hướng chính"
    >
      <div className="edu-sidebar-groups">
        {groups.map((grp) => (
          <div key={grp.title} className="edu-sidebar-group">
            <div className="edu-sidebar-group-title">{grp.title}</div>
            <nav className="edu-sidebar-nav">
              {grp.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  title={collapsed ? `${item.label} (${item.code})` : undefined}
                  className={({ isActive }) =>
                    `edu-nav-item ${isActive ? "active" : ""}`
                  }
                >
                  <span
                    className="edu-nav-icon-box"
                    style={{
                      "--item-color": item.color,
                      "--item-bg": item.bg,
                    }}
                    aria-hidden="true"
                  >
                    {ICONS[item.icon]}
                  </span>
                  <span className="edu-nav-label">{item.label}</span>
                  <span className="edu-nav-code">{item.code}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      <div className="edu-sidebar-bottom">
        <div className="edu-year-card">
          <div className="edu-year-title">{yearCardTitle}</div>
          <div className="edu-year-sub">{yearCardSub}</div>
        </div>

        <div className="edu-sidebar-util">
          <button
            type="button"
            className="edu-help-btn"
            onClick={handleHelp}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2" />
            </svg>
            <span>Trợ giúp</span>
          </button>

          <button
            type="button"
            className="edu-collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
            title={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m11 17-5-5 5-5" />
              <path d="m18 17-5-5 5-5" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
