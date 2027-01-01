import "../admin/AdminDashboardPage.css";

export default function DashboardHero({ title, name, summary, children }) {
  return (
    <section className="dashboard-hero" aria-label={title}>
      <div className="dashboard-hero-glow" aria-hidden="true" />
      <div className="dashboard-hero-left">
        <span className="dashboard-hero-pill">{title}</span>
        <h1 className="dashboard-hero-title">Xin chào {name}</h1>
        <p className="dashboard-hero-sub">{summary}</p>
      </div>
      {children && <div className="dashboard-hero-actions">{children}</div>}
    </section>
  );
}
