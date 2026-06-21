import styles from "@/components/common/Button.module.scss";

export function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  icon: Icon,
  iconOnlyOnCompact = false,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      className={`${styles.root} ${styles[variant]} ${styles[size]} ${
        iconOnlyOnCompact ? styles.iconOnlyOnCompact : ""
      } ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {Icon ? <Icon size={16} aria-hidden="true" /> : null}
      <span>{isLoading ? "Please wait" : children}</span>
    </button>
  );
}
