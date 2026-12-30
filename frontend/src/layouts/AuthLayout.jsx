// [SV1] Trang khuôn mẫu cho khu vực Đăng nhập Desktop & Mobile (C01, M01)
import { Outlet } from "react-router-dom";
import ThemeToggle from "./ThemeToggle.jsx";
import SeasonalEffects from "./SeasonalEffects.jsx";
import "./layout.css";

const FEATURES = [
  {
    key: "users",
    color: "#38BDF8",
    text: "Quản lý hồ sơ, tiếp nhận & xếp lớp chuẩn quy định",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    key: "shield",
    color: "#34D399",
    text: "Phân quyền rõ ràng: Giáo vụ, Giáo viên, Học sinh",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    key: "chart",
    color: "#FBBF24",
    text: "Theo dõi điểm số, điểm danh & báo cáo trực quan",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V10" />
        <path d="M12 20V4" />
        <path d="M6 20v-6" />
      </svg>
    ),
  },
];

const STATS = [
  { value: "482", label: "Học sinh", color: "#38BDF8" },
  { value: "15", label: "Lớp học", color: "#A78BFA" },
  { value: "38", label: "Giáo viên", color: "#34D399" },
  { value: "13", label: "Môn học", color: "#FBBF24" },
];

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <SeasonalEffects />
      <aside className="auth-brand-panel" aria-label="Giới thiệu hệ thống">
        <div className="auth-orb auth-orb-1" aria-hidden="true" />
        <div className="auth-orb auth-orb-2" aria-hidden="true" />
        <div className="auth-orb auth-orb-3" aria-hidden="true" />

        <div className="auth-brand-content">
          <div className="auth-brand-logo">
            <div className="auth-brand-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
            <div>
              <div className="auth-brand-name">EduPortal THPT</div>
              <div className="auth-brand-sub">SE347.R11 • Nhóm 05</div>
            </div>
          </div>

          <div className="auth-hero">
            <div className="auth-year-badge">
              <span className="auth-year-dot" />
              <span>NĂM HỌC 2026 – 2027</span>
            </div>

            <h1 className="auth-hero-title">
              Hệ thống Quản lý
              <br />
              Học sinh THPT
            </h1>

            <p className="auth-hero-desc">
              Nền tảng học vụ hiện đại giúp số hóa hồ sơ học sinh, xếp lớp, phân
              công giảng dạy và tra cứu kết quả học tập nhanh chóng.
            </p>

            <div className="auth-stats-preview">
              {STATS.map((item) => (
                <div key={item.label} className="auth-stat-item">
                  <span className="auth-stat-value">{item.value}</span>
                  <span className="auth-stat-label" style={{ color: item.color }}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <ul className="auth-feature-list">
              {FEATURES.map((feat) => (
                <li key={feat.key} className="auth-feature-item">
                  <span className="auth-feature-icon" style={{ color: feat.color }}>
                    {feat.icon}
                  </span>
                  <span>{feat.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-brand-footer">
            © 2026 SE347.R11 – Công nghệ Web &amp; Ứng dụng (UIT)
          </div>
        </div>
      </aside>

      <header className="auth-mobile-header" aria-label="EduPortal THPT">
        <div className="auth-mobile-topbar">
          <ThemeToggle variant="glass" />
        </div>
        <div className="auth-brand-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
          </svg>
        </div>
        <div className="auth-mobile-title">EduPortal THPT</div>
        <div className="auth-mobile-year">Năm học 2026 – 2027</div>
      </header>

      <main className="auth-form-panel">
        <div className="auth-desktop-topbar">
          <ThemeToggle variant="surface" />
        </div>
        <div className="auth-form-center">
          <div className="auth-card">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="auth-mobile-footer">
        © 2026 SE347.R11 – Nhóm 05 • Hệ thống QLHS THPT
      </footer>
    </div>
  );
}
