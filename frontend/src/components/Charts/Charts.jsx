import "../ui.css";

export function BarChart({
  data = [],
  height = 200,
  min = 50,
  max = 100,
  threshold = 90,
  color = "var(--color-info)",
  belowColor = "var(--color-warning)",
  format = (v) => `${v.toFixed(1)}%`,
}) {
  if (data.length === 0) return <div className="ui-empty-chart">Chưa có dữ liệu để vẽ biểu đồ.</div>;
  return (
    <div className="ui-bar-chart" style={{ height: height + 48 }}>
      {data.map((d) => {
        const ratio = Math.max(0, Math.min(1, (d.value - min) / (max - min)));
        return (
          <div className="ui-bar-col" key={d.label} title={`${d.label}: ${format(d.value)}`}>
            <span className="ui-bar-value">{format(d.value)}</span>
            <span
              className="ui-bar"
              style={{ height: Math.max(6, Math.round(height * ratio)), background: d.value >= threshold ? color : belowColor }}
            />
            <span className="ui-bar-label">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ segments = [], size = 150, thickness = 26, centerLabel, centerSub }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Biểu đồ phân bố">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-border)" strokeWidth={thickness} />
      {total > 0 &&
        segments.map((s) => {
          const len = (s.value / total) * circumference;
          const el = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${len} ${circumference - len}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            >
              <title>{`${s.label}: ${s.value}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
      {centerLabel !== undefined && (
        <text x="50%" y="48%" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--color-text)">
          {centerLabel}
        </text>
      )}
      {centerSub && (
        <text x="50%" y="62%" textAnchor="middle" fontSize="12" fill="var(--color-text-muted)">
          {centerSub}
        </text>
      )}
    </svg>
  );
}

export function Legend({ items = [], vertical = false }) {
  return (
    <div className={vertical ? "ui-donut-legend" : "ui-legend"}>
      {items.map((it) => (
        <div className="ui-legend-item" key={it.label}>
          <span className="ui-dot" style={{ background: it.color }} />
          {it.label}
          {it.value !== undefined && <span className="value">{it.value}</span>}
        </div>
      ))}
    </div>
  );
}
