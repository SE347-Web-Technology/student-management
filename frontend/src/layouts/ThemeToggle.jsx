// [SV1] Nút chuyển đổi giao diện Sáng / Tối (dùng trong AuthLayout và MainLayout)
import { useTheme } from "../context/ThemeContext.jsx";

export default function ThemeToggle({ variant = "surface" }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className={`theme-toggle theme-toggle-${variant}`}
      role="group"
      aria-label="Chuyển đổi giao diện Sáng / Tối"
    >
      <button
        type="button"
        className={`theme-toggle-opt ${theme === "light" ? "active" : ""}`}
        onClick={() => setTheme("light")}
        aria-pressed={theme === "light"}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
        <span>Sáng</span>
      </button>

      <button
        type="button"
        className={`theme-toggle-opt ${theme === "dark" ? "active" : ""}`}
        onClick={() => setTheme("dark")}
        aria-pressed={theme === "dark"}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
        <span>Tối</span>
      </button>
    </div>
  );
}
