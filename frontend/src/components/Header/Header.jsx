import Icon from "../Icon/Icon.jsx";
import "../ui.css";

const ROLE_LABEL = {
  GIAO_VU: "Giáo vụ",
  GIAO_VIEN: "Giáo viên",
  PHU_HUYNH: "Học sinh / Phụ huynh",
};

function cleanName(fullName = "") {
  return fullName.replace(/\(.*?\)/g, "").trim();
}

function initials(fullName = "") {
  const words = cleanName(fullName).split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return words
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export default function Header({ user, onToggleSidebar, onLogout, yearLabel = "Năm học 2026 – 2027" }) {
  const roleLabel = ROLE_LABEL[user?.role] || "Khách";
  const name = cleanName(user?.fullName) || "Khách";

  return (
    <header className="ui-header">
      <div className="ui-header-brand">
        <button
          type="button"
          className="ui-header-btn mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Mở menu điều hướng"
        >
          <Icon name="menu" size={16} />
        </button>
        <span className="ui-header-logo">
          <Icon name="cap" size={19} />
        </span>
        <span className="ui-header-title">EduPortal THPT</span>
      </div>

      <div className="ui-header-right">
        <span className="ui-header-year">{yearLabel}</span>
        <span className="ui-header-avatar" title={name}>
          {initials(user?.fullName)}
        </span>
        <span className="ui-header-user">
          {name} • {roleLabel}
        </span>
        <button type="button" className="ui-header-btn" onClick={onLogout}>
          <Icon name="logout" size={14} />
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
