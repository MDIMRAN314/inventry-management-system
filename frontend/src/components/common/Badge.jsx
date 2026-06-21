import styles from "@/components/common/Badge.module.scss";

export function Badge({ children, tone = "neutral", className = "" }) {
  return (
    <span className={`${styles.root} ${styles[tone]} ${className}`}>
      {children}
    </span>
  );
}
