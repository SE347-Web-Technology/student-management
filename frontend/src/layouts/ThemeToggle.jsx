// [SV1] Nút chuyển đổi 4 chế độ giao diện: Sáng / Tối / Tết / Mùa Đông
import { useTheme } from "../context/ThemeContext.jsx";

const THEME_OPTIONS = [
  { key: "light", label: "Sáng", icon: "☀️" },
  { key: "dark", label: "Tối", icon: "🌙" },
  { key: "tet", label: "Tết", icon: "🧧" },
  { key: "winter", label: "Đông", icon: "❄️" },
];

export default function ThemeToggle({ variant = "surface" }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className={`theme-toggle theme-toggle-${variant}`}
      role="group"
      aria-label="Chuyển đổi giao diện Sáng / Tối / Tết / Mùa Đông"
    >
      {THEME_OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          className={`theme-toggle-opt ${theme === opt.key ? "active" : ""}`}
          onClick={() => setTheme(opt.key)}
          aria-pressed={theme === opt.key}
        >
          <span className="theme-toggle-emoji" aria-hidden="true">
            {opt.icon}
          </span>
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}
