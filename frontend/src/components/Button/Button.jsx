import Icon from "../Icon/Icon.jsx";

export default function Button({
  variant = "primary",
  size = "md",
  icon,
  type = "button",
  className = "",
  children,
  ...props
}) {
  const cls = ["btn", `btn-${variant}`, size === "sm" ? "btn-sm" : "", className].filter(Boolean).join(" ");
  return (
    <button type={type} className={cls} {...props}>
      {icon && <Icon name={icon} size={size === "sm" ? 13 : 15} />}
      {children}
    </button>
  );
}
