import { useEffect, useState } from "react";
import Icon from "../Icon/Icon.jsx";
import "../ui.css";

const TYPES = {
  success: { icon: "check", tone: "tone-green", title: "Thành công" },
  danger: { icon: "x", tone: "tone-red", title: "Có lỗi xảy ra" },
  warning: { icon: "alert", tone: "tone-amber", title: "Cần kiểm tra lại" },
  info: { icon: "info", tone: "tone-blue", title: "Thông báo" },
};

export default function Toast({ message, type = "success", title, onClose, duration = 3500 }) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    setVisible(Boolean(message));
    if (!message || !duration) return undefined;
    const timer = setTimeout(() => {
      setVisible(false);
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration]);

  if (!message || !visible) return null;
  const cfg = TYPES[type] || TYPES.success;

  const close = () => {
    setVisible(false);
    onClose?.();
  };

  return (
    <div className={`ui-toast ${TYPES[type] ? type : "success"}`} role={type === "danger" ? "alert" : "status"}>
      <span className={`ui-toast-icon ${cfg.tone}`}>
        <Icon name={cfg.icon} size={15} strokeWidth={2.5} />
      </span>
      <div className="ui-toast-body">
        <div className="ui-toast-title">{title || cfg.title}</div>
        <div className="ui-toast-message">{message}</div>
      </div>
      <button type="button" className="ui-icon-btn" style={{ width: 22, height: 22 }} onClick={close} aria-label="Đóng thông báo">
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}
