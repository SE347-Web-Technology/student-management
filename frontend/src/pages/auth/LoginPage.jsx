// [SV1] Trang Đăng nhập dùng chung - Desktop (C01)
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "../../components/index.js";
import { authService } from "../../services/authService.js";
import "./LoginPage.css";

const DEMO_ACCOUNTS = [
  {
    username: "giaovu",
    label: "Giáo vụ",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    username: "gv01",
    label: "Giáo viên",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ),
  },
  {
    username: "hs01",
    label: "Học sinh / PH",
    shortLabel: "HS / PH",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
];

export default function LoginPage() {
  const [username, setUsername] = useState("giaovu");
  const [password, setPassword] = useState("123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ message: "", type: "danger" });
  const navigate = useNavigate();

  const redirectByRole = (role) => {
    if (role === "GIAO_VU") navigate("/admin/dashboard");
    else if (role === "GIAO_VIEN") navigate("/teacher/dashboard");
    else navigate("/student/dashboard");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice({ message: "", type: "danger" });
    setLoading(true);
    try {
      const user = await authService.login(username.trim(), password);
      redirectByRole(user.role);
    } catch (err) {
      setNotice({ message: err.message || "Đăng nhập thất bại.", type: "danger" });
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoUsername) => {
    setNotice({ message: "", type: "danger" });
    setLoading(true);
    try {
      const user = await authService.login(demoUsername, "123");
      redirectByRole(user.role);
    } catch (err) {
      setNotice({ message: err.message || "Đăng nhập thất bại.", type: "danger" });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setNotice({
      message: "Vui lòng liên hệ Phòng Giáo vụ để được cấp lại mật khẩu tài khoản.",
      type: "warning",
    });
  };

  return (
    <div className="login-container">
      <div className="login-header">
        <h2 className="login-title">Đăng nhập</h2>
        <p className="login-subtitle">
          Chào mừng trở lại! Vui lòng nhập thông tin tài khoản.
        </p>
      </div>

      <Toast message={notice.message} type={notice.type} />

      <form className="login-form" onSubmit={handleSubmit}>
        <div className="login-field">
          <label className="login-label" htmlFor="login-username">
            Tên đăng nhập
          </label>
          <div className="login-input-wrap">
            <span className="login-input-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>
            <input
              id="login-username"
              type="text"
              className="login-input"
              placeholder="Nhập tên đăng nhập..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
        </div>

        <div className="login-field">
          <label className="login-label" htmlFor="login-password">
            Mật khẩu
          </label>
          <div className="login-input-wrap">
            <span className="login-input-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className="login-input"
              placeholder="Nhập mật khẩu..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="login-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="login-options">
          <label className="login-checkbox-label">
            <input
              type="checkbox"
              className="login-checkbox-input"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span className="login-checkbox-box" aria-hidden="true">
              {rememberMe && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              )}
            </span>
            <span>Ghi nhớ đăng nhập</span>
          </label>

          <button
            type="button"
            className="login-forgot-btn"
            onClick={handleForgotPassword}
          >
            Quên mật khẩu?
          </button>
        </div>

        <button
          type="submit"
          className="login-submit-btn"
          disabled={loading || !username.trim() || !password}
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>

      <div className="login-demo-zone">
        <div className="login-demo-header">
          <span className="login-demo-pill">DEMO</span>
          <span className="login-demo-label">Vào nhanh tài khoản mẫu:</span>
        </div>

        <div className="login-demo-grid">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.username}
              type="button"
              className="login-demo-btn"
              onClick={() => quickLogin(acc.username)}
              disabled={loading}
            >
              {acc.icon}
              {acc.shortLabel ? (
                <>
                  <span className="login-demo-text-full">{acc.label}</span>
                  <span className="login-demo-text-short">{acc.shortLabel}</span>
                </>
              ) : (
                <span>{acc.label}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
