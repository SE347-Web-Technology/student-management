import Icon from "../Icon/Icon.jsx";
import "../ui.css";

export default function StatCard({ title, value, subtitle, icon, tone = "blue", badge }) {
  return (
    <div className="ui-stat">
      {(icon || badge) && (
        <div className="ui-stat-top">
          {icon ? (
            <span className={`ui-stat-icon tone-${tone}`}>
              <Icon name={icon} size={20} />
            </span>
          ) : (
            <span />
          )}
          {badge && <span className={`badge badge-${tone}`}>{badge}</span>}
        </div>
      )}
      <div className="ui-stat-value">{value}</div>
      <div>
        <div className="ui-stat-title">{title}</div>
        {subtitle && <div className="ui-stat-subtitle">{subtitle}</div>}
      </div>
    </div>
  );
}
