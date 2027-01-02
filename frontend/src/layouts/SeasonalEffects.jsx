// [SV1] Lớp hiệu ứng động theo mùa: Tuyết rơi & Xe tuần lộc (Mùa Đông), Hoa mai, Đèn lồng & Múa Lân (Tết)
import { useTheme } from "../context/ThemeContext.jsx";
import "./SeasonalEffects.css";

const SNOWFLAKES = [
  { left: "4%", size: "14px", duration: "11s", delay: "0s", sway: "4s", opacity: 0.75, char: "❄" },
  { left: "11%", size: "18px", duration: "14s", delay: "-3s", sway: "5s", opacity: 0.65, char: "❅" },
  { left: "19%", size: "12px", duration: "9.5s", delay: "-6s", sway: "3.5s", opacity: 0.7, char: "❆" },
  { left: "28%", size: "16px", duration: "12.5s", delay: "-1.5s", sway: "4.5s", opacity: 0.8, char: "❄" },
  { left: "37%", size: "20px", duration: "15s", delay: "-8s", sway: "5.2s", opacity: 0.55, char: "❅" },
  { left: "46%", size: "13px", duration: "10.5s", delay: "-4s", sway: "3.8s", opacity: 0.75, char: "❄" },
  { left: "55%", size: "17px", duration: "13s", delay: "-2s", sway: "4.2s", opacity: 0.7, char: "❆" },
  { left: "64%", size: "15px", duration: "11.5s", delay: "-7s", sway: "4.8s", opacity: 0.65, char: "❄" },
  { left: "73%", size: "19px", duration: "14.5s", delay: "-5s", sway: "5s", opacity: 0.6, char: "❅" },
  { left: "82%", size: "13px", duration: "10s", delay: "-9s", sway: "3.6s", opacity: 0.75, char: "❄" },
  { left: "90%", size: "16px", duration: "12s", delay: "-2.5s", sway: "4.4s", opacity: 0.7, char: "❆" },
  { left: "96%", size: "14px", duration: "11s", delay: "-6.5s", sway: "4s", opacity: 0.65, char: "❄" },
];

const TET_PETALS = [
  { left: "5%", size: "16px", duration: "11s", delay: "0s", sway: "4s", opacity: 0.85, char: "🌼" },
  { left: "14%", size: "15px", duration: "13.5s", delay: "-3s", sway: "4.8s", opacity: 0.8, char: "🌸" },
  { left: "24%", size: "14px", duration: "10s", delay: "-5.5s", sway: "3.6s", opacity: 0.8, char: "🌼" },
  { left: "35%", size: "17px", duration: "14s", delay: "-2s", sway: "5s", opacity: 0.75, char: "✨" },
  { left: "46%", size: "15px", duration: "11.5s", delay: "-7s", sway: "4.2s", opacity: 0.85, char: "🌼" },
  { left: "58%", size: "16px", duration: "12.5s", delay: "-1s", sway: "4.5s", opacity: 0.8, char: "🌸" },
  { left: "69%", size: "14px", duration: "10.5s", delay: "-6s", sway: "3.8s", opacity: 0.8, char: "🌼" },
  { left: "79%", size: "17px", duration: "13s", delay: "-4s", sway: "4.6s", opacity: 0.8, char: "🧧" },
  { left: "88%", size: "15px", duration: "11s", delay: "-8s", sway: "4s", opacity: 0.85, char: "🌼" },
  { left: "95%", size: "15px", duration: "12s", delay: "-2.5s", sway: "4.4s", opacity: 0.75, char: "🌸" },
];

function LanternSvg() {
  return (
    <svg width="34" height="58" viewBox="0 0 34 58" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="17" y1="0" x2="17" y2="10" stroke="#F59E0B" strokeWidth="2" />
      <rect x="11" y="9" width="12" height="4" rx="2" fill="#F59E0B" />
      <ellipse cx="17" cy="26" rx="14" ry="14" fill="#DC2626" stroke="#FDE047" strokeWidth="1.5" />
      <ellipse cx="17" cy="26" rx="7" ry="14" stroke="#FDE047" strokeWidth="1" opacity="0.7" />
      <text x="17" y="30" textAnchor="middle" fill="#FEF08A" fontSize="10" fontWeight="700">
        Tết
      </text>
      <rect x="11" y="39" width="12" height="4" rx="2" fill="#F59E0B" />
      <line x1="14" y1="43" x2="13" y2="55" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="17" y1="43" x2="17" y2="57" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
      <line x1="20" y1="43" x2="21" y2="55" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function SeasonalEffects() {
  const { theme } = useTheme();

  if (theme !== "tet" && theme !== "winter") return null;

  if (theme === "winter") {
    return (
      <>
        <div className="winter-frost-bar" aria-hidden="true" />
        <div className="seasonal-overlay" aria-hidden="true">
          {SNOWFLAKES.map((p, idx) => (
            <span
              key={idx}
              className="seasonal-particle snowflake"
              style={{
                "--left": p.left,
                "--size": p.size,
                "--duration": p.duration,
                "--delay": p.delay,
                "--sway": p.sway,
                "--opacity": p.opacity,
              }}
            >
              {p.char}
            </span>
          ))}
        </div>
        <div className="winter-parade" aria-hidden="true">
          <div className="winter-sleigh-pill">
            <span>🦌</span>
            <span>🛷</span>
            <span>🎅 Giáng Sinh An Lành ❄️</span>
          </div>
        </div>
      </>
    );
  }

  // Theme Tết
  return (
    <>
      <div className="tet-lantern tet-lantern-left" aria-hidden="true">
        <LanternSvg />
      </div>
      <div className="tet-lantern tet-lantern-right" aria-hidden="true">
        <LanternSvg />
      </div>
      <div className="seasonal-overlay" aria-hidden="true">
        {TET_PETALS.map((p, idx) => (
          <span
            key={idx}
            className="seasonal-particle"
            style={{
              "--left": p.left,
              "--size": p.size,
              "--duration": p.duration,
              "--delay": p.delay,
              "--sway": p.sway,
              "--opacity": p.opacity,
            }}
          >
            {p.char}
          </span>
        ))}
      </div>
      <div className="tet-lion-parade" aria-hidden="true">
        <div className="tet-lion-runner">
          <span className="tet-lion-emoji">🦁</span>
          <span>Múa Lân Chúc Tết 2026</span>
          <span>🥁</span>
        </div>
      </div>
    </>
  );
}
