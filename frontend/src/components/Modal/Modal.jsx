import { useEffect } from "react";
import Button from "../Button/Button.jsx";
import Icon from "../Icon/Icon.jsx";
import "../ui.css";

function useEscape(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen || !onClose) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);
}

export default function Modal({ isOpen, title, subtitle, onClose, children, footer, maxWidth = "600px" }) {
  useEscape(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div className="ui-modal-overlay">
      <div className="ui-modal" style={{ maxWidth }} role="dialog" aria-modal="true" aria-label={title}>
        <div className="ui-modal-head">
          <div>
            <h3 className="ui-modal-title">{title}</h3>
            {subtitle && <p className="ui-modal-subtitle">{subtitle}</p>}
          </div>
          {onClose && (
            <button type="button" className="ui-icon-btn" onClick={onClose} aria-label="Đóng">
              <Icon name="x" size={18} />
            </button>
          )}
        </div>
        {children}
        {footer && <div className="ui-modal-actions">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  tone = "danger",
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  loading = false,
  onConfirm,
  onClose,
}) {
  useEscape(isOpen, onClose);
  if (!isOpen) return null;
  const danger = tone === "danger";

  return (
    <div className="ui-modal-overlay">
      <div className="ui-modal" style={{ maxWidth: "440px", padding: "24px" }} role="alertdialog" aria-modal="true" aria-label={title}>
        <span className={`ui-confirm-icon ${danger ? "tone-red" : "tone-blue"}`}>
          <Icon name={danger ? "alert" : "help"} size={20} />
        </span>
        <h3 className="ui-modal-title">{title}</h3>
        {message && <p className="ui-confirm-message">{message}</p>}
        <div className="ui-modal-actions">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} disabled={loading}>
            {loading ? "Đang xử lý..." : confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
