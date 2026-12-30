// [SV1] Quản lý trạng thái giao diện 4 chế độ (Sáng / Tối / Tết / Mùa Đông) đồng bộ toàn website
import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "eduportal_theme";
const VALID_THEMES = ["light", "dark", "tet", "winter"];
const ThemeContext = createContext(null);

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (VALID_THEMES.includes(saved)) return saved;
  } catch {
    // ignore storage access errors
  }
  return "light";
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  const setTheme = (next) => {
    if (VALID_THEMES.includes(next)) {
      setThemeState(next);
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage write errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        isDark: theme === "dark",
        isTet: theme === "tet",
        isWinter: theme === "winter",
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
