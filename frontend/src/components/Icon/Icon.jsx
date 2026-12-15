const P = (d) => ["path", d];
const C = (cx, cy, r) => ["circle", cx, cy, r];
const R = (x, y, w, h, rx) => ["rect", x, y, w, h, rx];

const ICONS = {
  home: [P("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z")],
  users: [C(9, 8, 4), P("M2 21v-1a6 6 0 0 1 12 0v1"), P("M16 3.13a4 4 0 0 1 0 7.75"), P("M22 21v-1a6 6 0 0 0-4-5.65")],
  layers: [P("m12 2 10 5-10 5L2 7z"), P("m2 17 10 5 10-5"), P("m2 12 10 5 10-5")],
  book: [P("M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"), P("M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5")],
  award: [C(12, 8, 6), P("M15.5 12.9 17 22l-5-3-5 3 1.5-9.1")],
  chart: [P("M3 3v18h18"), P("M8 17v-5"), P("M13 17V8"), P("M18 17v-3")],
  star: [P("m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z")],
  sliders: [P("M4 21v-7"), P("M4 10V3"), P("M12 21v-9"), P("M12 8V3"), P("M20 21v-5"), P("M20 12V3"), P("M1 14h6"), P("M9 8h6"), P("M17 16h6")],
  shield: [P("M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z")],
  search: [C(11, 11, 7), P("m20 20-3.5-3.5")],
  x: [P("M18 6 6 18"), P("m6 6 12 12")],
  check: [P("M20 6 9 17l-5-5")],
  alert: [P("M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"), P("M12 9v4"), P("M12 17h.01")],
  info: [C(12, 12, 10), P("M12 16v-4"), P("M12 8h.01")],
  cap: [P("M22 10 12 5 2 10l10 5 10-5z"), P("M6 12v5c3 3 9 3 12 0v-5")],
  logout: [P("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"), P("m16 17 5-5-5-5"), P("M21 12H9")],
  menu: [P("M3 6h18"), P("M3 12h18"), P("M3 18h18")],
  chevronLeft: [P("m15 18-6-6 6-6")],
  chevronRight: [P("m9 18 6-6-6-6")],
  download: [P("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"), P("m7 10 5 5 5-5"), P("M12 15V3")],
  printer: [P("M6 9V2h12v7"), P("M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"), R(6, 14, 12, 8, 1)],
  plus: [P("M12 5v14"), P("M5 12h14")],
  help: [C(12, 12, 10), P("M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"), P("M12 17h.01")],
  lock: [R(3, 11, 18, 11, 2), P("M7 11V7a5 5 0 0 1 10 0v4")],
  unlock: [R(3, 11, 18, 11, 2), P("M7 11V7a5 5 0 0 1 9.9-1")],
  calendar: [R(3, 4, 18, 18, 2), P("M16 2v4"), P("M8 2v4"), P("M3 10h18")],
  rotate: [P("M3 12a9 9 0 1 0 3-6.7L3 8"), P("M3 3v5h5")],
};

export const ICON_NAMES = Object.keys(ICONS);

export default function Icon({ name, size = 16, strokeWidth = 2, className, style, title }) {
  const shapes = ICONS[name];
  if (!shapes) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flexShrink: 0, ...style }}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title && <title>{title}</title>}
      {shapes.map(([type, ...a], i) => {
        if (type === "circle") return <circle key={i} cx={a[0]} cy={a[1]} r={a[2]} />;
        if (type === "rect") return <rect key={i} x={a[0]} y={a[1]} width={a[2]} height={a[3]} rx={a[4]} />;
        return <path key={i} d={a[0]} />;
      })}
    </svg>
  );
}
