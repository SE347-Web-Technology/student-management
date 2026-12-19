// [SV1] Trang chủ Dashboard Giáo vụ (A01)
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DataTable } from "../../components/index.js";
import { studentService } from "../../services/studentService.js";
import { catalogService } from "../../services/catalogService.js";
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

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState({ students: 0, classes: 0, teachers: 0, subjects: 0 });
  const [classes, setClasses] = useState([]);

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

  const kpiCards = [
    {
      key: "students",
      title: "Tổng số học sinh",
      value: counts.students,
      subtitle: "Hồ sơ đang theo học",
      badge: "Đang theo học",
      tone: "blue",
    },
    {
      key: "classes",
      title: "Tổng số lớp học",
      value: counts.classes,
      subtitle: "Khối 10, 11, 12",
      badge: `Tối đa ${MAX_CLASS_SIZE} HS`,
      tone: "sky",
    },
    {
      key: "teachers",
      title: "Đội ngũ giáo viên",
      value: counts.teachers,
      subtitle: "Đang giảng dạy",
      badge: "100% phân công",
      tone: "green",
    },
    {
      key: "subjects",
      title: "Môn học",
      value: counts.subjects,
      subtitle: "Chương trình THPT",
      badge: "HK1 & HK2",
      tone: "amber",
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

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Trang chủ Dashboard Giáo vụ (A01)</h1>
          <p className="dashboard-subtitle">
            Tổng quan dữ liệu học vụ toàn trường năm học 2026–2027
          </p>
        </div>
      </div>

      <section className="dashboard-kpi-grid" aria-label="Thống kê nhanh">
        {kpiCards.map((item) => (
          <article key={item.key} className="kpi-card">
            <div className="kpi-card-top">
              <span className={`kpi-icon-box kpi-icon-${item.tone}`} aria-hidden="true">
                {KPI_ICONS[item.key]}
              </span>
              <span className={`kpi-pill kpi-icon-${item.tone}`}>{item.badge}</span>
            </div>
            <div className="kpi-value">{item.value}</div>
            <div className="kpi-meta">
              <span className="kpi-label">{item.title}</span>
              <span className="kpi-sub">{item.subtitle}</span>
            </div>
          </article>
        ))}
      </section>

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
            { key: "tenGvcn", title: "Giáo viên chủ nhiệm" },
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
