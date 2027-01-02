import { useEffect, useRef, useState } from "react";

export const STATUS_LABEL = {
  CO_MAT: { text: "Có mặt", tone: "green" },
  VANG_CO_PHEP: { text: "Vắng có phép", tone: "amber" },
  VANG_KHONG_PHEP: { text: "Vắng không phép", tone: "red" },
};

const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const formatDate = (day) => day.split("-").reverse().join("/");
const describe = (row) => [row.buoiHoc === "SANG" ? "Sáng" : "Chiều",
  row.tenMon || "Chưa rõ môn", STATUS_LABEL[row.trangThai].text].join(" · ");

function calendarDays(start, end) {
  const date = new Date(start);
  const days = [];
  // Tính theo UTC để ngày học không bị lệch khi đổi múi giờ.
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  const last = new Date(end);
  while (date <= last) {
    days.push(date.toISOString().slice(0, 10));
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

export default function AttendanceCalendar({ rows, year, present }) {
  const byDay = new Map();
  for (const row of rows) {
    if (!byDay.has(row.ngay)) byDay.set(row.ngay, []);
    byDay.get(row.ngay).push(row);
  }
  const dates = [...byDay.keys()].sort();
  const latest = dates.at(-1);
  const [selected, setSelected] = useState(latest);
  const scroll = useRef(null);
  useEffect(() => {
    const box = scroll.current;
    const active = box.querySelector('[aria-pressed="true"]');
    if (active) box.scrollLeft = active.parentElement.offsetLeft - box.clientWidth / 2;
  }, [latest, year]);

  const start = year?.ngayBatdau ?? dates[0].slice(0, 8) + "01";
  const end = year?.ngayKetthuc ?? latest;
  const days = calendarDays(start, end);
  const rate = (100 * present / rows.length).toLocaleString("vi-VN", { maximumFractionDigits: 1 });

  return (
    <section className="card sv3-calendar" aria-label="Lịch chuyên cần">
      <div className="sv3-calendar-heading">
        <h2 className="card-title">Lịch chuyên cần</h2>
        <span>Có mặt <strong>{rate}%</strong> ({present}/{rows.length} buổi)</span>
      </div>
      <div className="sv3-calendar-body">
        <div className="sv3-weekdays" aria-hidden="true">
          {weekdays.map((label) => <span key={label}>{label}</span>)}
        </div>
        <div className="sv3-weeks" ref={scroll}>
          {days.map((day, index) => {
            const entries = byDay.get(day);
            const month = day.slice(5, 7);
            // Tránh chồng nhãn nếu năm học bắt đầu sát cuối tháng.
            const label = day >= start && (day.endsWith("-01") ||
              (day === start && (days[14] ?? end).slice(0, 7) === start.slice(0, 7)));
            return (
              <div className="sv3-day" key={day}>
                {label && <span className="sv3-month" style={{ top: `calc(-1 * var(--pitch) * ${index % 7 + 1})` }}>
                  Thg {Number(month)}
                </span>}
                {entries ? (
                  <button type="button" aria-pressed={day === selected}
                    aria-label={[formatDate(day), ...entries.map(describe)].join(", ")}
                    onFocus={() => setSelected(day)} onClick={() => setSelected(day)}
                    onMouseEnter={() => setSelected(day)}>
                    {entries.map((row) => <span key={row.phancongId + row.buoiHoc}
                      data-status={row.trangThai} />)}
                  </button>
                ) : day >= start && <span title={formatDate(day) + " · Chưa có dữ liệu"} />}
              </div>
            );
          })}
        </div>
      </div>
      <div className="sv3-calendar-key">
        {Object.entries(STATUS_LABEL).map(([status, { text }]) =>
          <span key={status}><i data-status={status} />{text}</span>)}
        <span><i />Chưa có dữ liệu</span>
      </div>
      <div className="sv3-day-details" aria-live="polite">
        <strong>{formatDate(selected)}</strong>
        {byDay.get(selected)?.map((row) =>
          <span key={row.phancongId + row.buoiHoc}>{describe(row)}</span>)}
      </div>
    </section>
  );
}
