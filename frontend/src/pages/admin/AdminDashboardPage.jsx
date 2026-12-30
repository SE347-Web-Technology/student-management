// [SV1] Trang chủ Dashboard Giáo vụ v4 (A01) — Hero Banner, Count-Up KPIs, Sparklines & Biểu đồ động
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DataTable } from "../../components/index.js";
import { studentService } from "../../services/studentService.js";
import { catalogService } from "../../services/catalogService.js";
import { authService } from "../../services/authService.js";
import { useTheme } from "../../context/ThemeContext.jsx";
import "./AdminDashboardPage.css";

const MAX_CLASS_SIZE = 40;

const KPI_ICONS = {
  students: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  classes: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  teachers: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  ),
  subjects: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  ),
};

function Sparkline({ color }) {
  return (
    <svg className="kpi-sparkline" width="76" height="30" viewBox="0 0 84 32" fill="none" aria-hidden="true">
      <path
        d="M2 24 C14 22, 18 14, 28 16 C38 18, 46 8, 56 10 C66 12, 74 4, 82 5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="82" cy="5" r="3" fill={color} />
    </svg>
  );
}

function useCountUp(target, duration = 550) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) {
      setVal(0);
      return;
    }
    let rafId;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * target));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);
  return val;
}

function getInitials(name = "") {
  const words = name.replace(/^(ThS\.|Cô|Thầy)\s*/i, "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "GV";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState({ students: 0, classes: 0, teachers: 0, subjects: 0 });
  const [classes, setClasses] = useState([]);
  const { theme } = useTheme();
  const user = authService.getCurrentUser();

  useEffect(() => {
    Promise.all([
      studentService.getAll(),
      catalogService.getClasses(),
      catalogService.getTeachers(),
      catalogService.getSubjects(),
    ]).then(([stus, clss, tchs, subjs]) => {
      setCounts({
        students: stus.length,
        classes: clss.length,
        teachers: tchs.length,
        subjects: subjs.length,
      });
      setClasses(clss);
    });
  }, []);

  const animStudents = useCountUp(counts.students);
  const animClasses = useCountUp(counts.classes);
  const animTeachers = useCountUp(counts.teachers);
  const animSubjects = useCountUp(counts.subjects);

  // Analytics computed from real classes data
  const analytics = useMemo(() => {
    const byGrade = [10, 11, 12].map((g) => {
      const clsInGrade = classes.filter((c) => Number(c.khoi) === g);
      const totalStu = clsInGrade.reduce((sum, c) => sum + Number(c.siSo || 0), 0);
      return { grade: g, classes: clsInGrade.length, students: totalStu };
    });
    const maxGradeStu = Math.max(1, ...byGrade.map((b) => b.students));
    const totalCapacity = Math.max(1, classes.length * MAX_CLASS_SIZE);
    const totalEnrolled = classes.reduce((sum, c) => sum + Number(c.siSo || 0), 0);
    const fillPct = Math.min(100, Math.round((totalEnrolled / totalCapacity) * 100));

    const openClasses = classes.filter((c) => Number(c.siSo) < MAX_CLASS_SIZE - 1).length;
    const nearFull = classes.filter((c) => Number(c.siSo) === MAX_CLASS_SIZE - 1).length;
    const fullClasses = classes.filter((c) => Number(c.siSo) >= MAX_CLASS_SIZE).length;

    return { byGrade, maxGradeStu, totalCapacity, totalEnrolled, fillPct, openClasses, nearFull, fullClasses };
  }, [classes]);

  const greetingName = user?.fullName || "Nguyễn Minh Tâm";
  const heroCopy =
    theme === "tet"
      ? {
          pill: "🧧 Xuân 2026 • Hiệu ứng hoa mai & múa lân",
          title: `Chúc mừng năm mới, ${greetingName} 🧧`,
          sub: `Toàn trường hiện có ${counts.students} học sinh tại ${counts.classes} lớp — Chúc năm học mới vạn sự như ý!`,
        }
      : theme === "winter"
      ? {
          pill: "❄️ Mùa Đông 2026 • Hiệu ứng tuyết rơi nhẹ",
          title: `Giáng sinh an lành, ${greetingName} ❄️`,
          sub: `Toàn trường hiện có ${counts.students} học sinh tại ${counts.classes} lớp — Chúc thầy cô và học sinh mùa thi thật tốt!`,
        }
      : {
          pill: "✨ Học kỳ 1 • Năm học 2026–2027",
          title: `Xin chào, ${greetingName} 👋`,
          sub: `Tổng quan dữ liệu học vụ toàn trường: ${counts.students} học sinh, ${counts.classes} lớp học và ${counts.teachers} giáo viên đang giảng dạy.`,
        };

  const kpiCards = [
    {
      key: "students",
      title: "Tổng số học sinh",
      value: animStudents,
      badge: "Đang theo học",
      tone: "blue",
      sparkColor: theme === "tet" ? "#DC2626" : theme === "winter" ? "#0284C7" : "#2563EB",
    },
    {
      key: "classes",
      title: "Tổng số lớp học",
      value: animClasses,
      badge: `${analytics.fillPct}% lấp đầy`,
      tone: "sky",
      sparkColor: theme === "tet" ? "#D97706" : "#0284C7",
    },
    {
      key: "teachers",
      title: "Đội ngũ giáo viên",
      value: animTeachers,
      badge: "100% phân công",
      tone: "green",
      sparkColor: "#059669",
    },
    {
      key: "subjects",
      title: "Môn học THPT",
      value: animSubjects,
      badge: "HK1 & HK2",
      tone: "amber",
      sparkColor: "#D97706",
    },
  ];

  const renderCapacity = (siSo = 0) => {
    const pct = Math.min(100, Math.round((siSo / MAX_CLASS_SIZE) * 100));
    const fillClass =
      siSo >= MAX_CLASS_SIZE
        ? "capacity-fill-full"
        : siSo >= MAX_CLASS_SIZE - 1
        ? "capacity-fill-warn"
        : "capacity-fill-normal";

    return (
      <div className="capacity-cell">
        <div className="capacity-track" aria-hidden="true">
          <div className={`capacity-fill ${fillClass}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="capacity-text">
          {siSo}/{MAX_CLASS_SIZE}
        </span>
      </div>
    );
  };

  const renderStatusBadge = (siSo = 0) => {
    if (siSo >= MAX_CLASS_SIZE) {
      return <span className="badge badge-danger">Đã đủ {MAX_CLASS_SIZE}</span>;
    }
    if (siSo >= MAX_CLASS_SIZE - 1) {
      return <span className="badge badge-warning">Sắp đầy</span>;
    }
    return <span className="badge badge-success">Còn chỗ</span>;
  };

  const donutRadius = 56;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutDash = (analytics.fillPct / 100) * donutCirc;

  return (
    <div className="dashboard-page">
      {/* 1. Hero Welcome Banner */}
      <section className="dashboard-hero" aria-label="Chào mừng">
        <div className="dashboard-hero-glow" aria-hidden="true" />
        <div className="dashboard-hero-left">
          <span className="dashboard-hero-pill">{heroCopy.pill}</span>
          <h1 className="dashboard-hero-title">{heroCopy.title}</h1>
          <p className="dashboard-hero-sub">{heroCopy.sub}</p>
        </div>
        <div className="dashboard-hero-actions">
          <Link to="/admin/students" className="hero-btn-white">
            + Tiếp nhận học sinh
          </Link>
          <Link to="/admin/reports" className="hero-btn-glass">
            Xem báo cáo →
          </Link>
        </div>
      </section>

      {/* 2. 4 KPI Stat Cards with Count-Up & Sparklines */}
      <section className="dashboard-kpi-grid" aria-label="Thống kê nhanh">
        {kpiCards.map((item) => (
          <article key={item.key} className="kpi-card">
            <div className="kpi-card-top">
              <span className={`kpi-icon-box kpi-icon-${item.tone}`} aria-hidden="true">
                {KPI_ICONS[item.key]}
              </span>
              <span className={`kpi-pill kpi-icon-${item.tone}`}>{item.badge}</span>
            </div>
            <div className="kpi-card-bottom">
              <div>
                <div className="kpi-value">{item.value}</div>
                <div className="kpi-label">{item.title}</div>
              </div>
              <Sparkline color={item.sparkColor} />
            </div>
          </article>
        ))}
      </section>

      {/* 3. Analytics Charts Row */}
      <section className="dashboard-charts-grid" aria-label="Biểu đồ trực quan">
        <div className="chart-card">
          <div className="chart-card-head">
            <div>
              <h2 className="chart-card-title">Phân bố học sinh theo Khối</h2>
              <p className="chart-card-sub">Tự động cập nhật từ danh sách lớp hiện tại</p>
            </div>
            <span className="badge">3 Khối • {classes.length} Lớp</span>
          </div>

          <div className="bar-chart-plot">
            {analytics.byGrade.map((g) => {
              const heightPct = Math.max(14, Math.round((g.students / analytics.maxGradeStu) * 100));
              return (
                <div key={g.grade} className="bar-col" title={`Khối ${g.grade}: ${g.students} HS (${g.classes} lớp)`}>
                  <span className="bar-count">{g.students} HS</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill bar-${g.grade}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="bar-label">Khối {g.grade}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-card-head">
            <div>
              <h2 className="chart-card-title">Tỷ lệ lấp đầy sĩ số toàn trường</h2>
              <p className="chart-card-sub">Định mức tối đa {MAX_CLASS_SIZE} học sinh / lớp</p>
            </div>
          </div>

          <div className="donut-body">
            <div className="donut-wrap">
              <svg width="148" height="148" viewBox="0 0 148 148">
                <circle
                  cx="74"
                  cy="74"
                  r={donutRadius}
                  fill="none"
                  stroke="var(--color-border)"
                  strokeWidth="15"
                />
                <circle
                  cx="74"
                  cy="74"
                  r={donutRadius}
                  fill="none"
                  stroke="var(--color-primary)"
                  strokeWidth="15"
                  strokeDasharray={`${donutDash} ${donutCirc}`}
                  strokeLinecap="round"
                  transform="rotate(-90 74 74)"
                  style={{ transition: "stroke-dasharray 0.7s ease" }}
                />
              </svg>
              <div className="donut-center">
                <span className="donut-pct">{analytics.fillPct}%</span>
                <span className="donut-sub">
                  {analytics.totalEnrolled}/{analytics.totalCapacity} chỗ
                </span>
              </div>
            </div>

            <div className="donut-legend">
              <div className="donut-legend-item">
                <span className="donut-dot" style={{ background: "var(--color-primary)" }} />
                <div>
                  <div className="donut-legend-label">Còn chỗ (&lt; 39 HS)</div>
                  <div className="donut-legend-val">{analytics.openClasses} lớp</div>
                </div>
              </div>
              <div className="donut-legend-item">
                <span className="donut-dot" style={{ background: "var(--color-warning)" }} />
                <div>
                  <div className="donut-legend-label">Sắp đầy (39/40)</div>
                  <div className="donut-legend-val">{analytics.nearFull} lớp</div>
                </div>
              </div>
              <div className="donut-legend-item">
                <span className="donut-dot" style={{ background: "var(--color-danger)" }} />
                <div>
                  <div className="donut-legend-label">Đã đủ 40/40</div>
                  <div className="donut-legend-val">{analytics.fullClasses} lớp</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Quick Actions */}
      <section className="dashboard-card" aria-label="Lối tắt nghiệp vụ">
        <h2 className="dashboard-card-title">Lối tắt nghiệp vụ</h2>
        <div className="dashboard-actions">
          <Link to="/admin/students" className="dashboard-action-btn primary">
            + Tiếp nhận học sinh
          </Link>
          <Link to="/admin/classes" className="dashboard-action-btn">
            Quản lý lớp &amp; xếp lớp
          </Link>
          <Link to="/admin/subjects" className="dashboard-action-btn">
            Môn học &amp; phân công GV
          </Link>
          <Link to="/admin/accounts" className="dashboard-action-btn">
            Cấp tài khoản người dùng
          </Link>
          <Link to="/admin/reports" className="dashboard-action-btn">
            Xem báo cáo tổng kết
          </Link>
        </div>
      </section>

      {/* 5. Class Enrollment Table */}
      <section className="dashboard-card" aria-label="Tình hình sĩ số các lớp">
        <div className="dashboard-card-header">
          <h2 className="dashboard-card-title">Tình hình sĩ số các lớp</h2>
          <Link to="/admin/classes" className="dashboard-link-all">
            Xem tất cả {classes.length} lớp →
          </Link>
        </div>
        <DataTable
          data={classes}
          columns={[
            {
              key: "tenLop",
              title: "Lớp",
              render: (r) => <span className="class-name-cell">{r.tenLop}</span>,
            },
            {
              key: "khoi",
              title: "Khối",
              render: (r) => <span className="badge">Khối {r.khoi}</span>,
            },
            {
              key: "tenGvcn",
              title: "Giáo viên chủ nhiệm",
              render: (r) => (
                <div className="gvcn-cell">
                  <span className="gvcn-avatar" aria-hidden="true">
                    {getInitials(r.tenGvcn)}
                  </span>
                  <span>{r.tenGvcn || "Chưa phân công"}</span>
                </div>
              ),
            },
            {
              key: "siSo",
              title: "Sĩ số hiện tại",
              render: (r) => renderCapacity(r.siSo),
            },
            {
              key: "status",
              title: "Trạng thái",
              render: (r) => renderStatusBadge(r.siSo),
            },
          ]}
        />
      </section>
    </div>
  );
}
