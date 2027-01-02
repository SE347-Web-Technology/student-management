import { useId } from "react";
import Icon from "../Icon/Icon.jsx";
import "../ui.css";

export function InputField({ label, error, hint, compact = false, className = "", id, ...props }) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={`ui-field ${compact ? "compact" : ""} ${className}`.trim()}>
      {label && (
        <label className="ui-field-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        {...props}
        className={`ui-input ${error ? "invalid" : ""}`}
      />
      {error ? <span className="ui-field-error">{error}</span> : hint && <span className="ui-field-hint">{hint}</span>}
    </div>
  );
}

export function SelectField({ label, options = [], error, hint, compact = false, className = "", id, ...props }) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <div className={`ui-field ${compact ? "compact" : ""} ${className}`.trim()}>
      {label && (
        <label className="ui-field-label" htmlFor={selectId}>
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        {...props}
        className={`ui-input ${error ? "invalid" : ""}`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? <span className="ui-field-error">{error}</span> : hint && <span className="ui-field-hint">{hint}</span>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Tìm kiếm...", width = 280 }) {
  return (
    <label className="ui-search" style={{ width }}>
      <Icon name="search" size={16} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}
