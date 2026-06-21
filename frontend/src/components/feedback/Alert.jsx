import styles from "@/components/feedback/Alert.module.scss";

export function Alert({ tone = "error", children }) {
  if (!children) {
    return null;
  }

  return (
    <div className={`${styles.root} ${styles[tone]}`} role="alert">
      {children}
    </div>
  );
}

