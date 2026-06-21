import styles from "@/components/feedback/LoadingState.module.scss";

export function LoadingState({ label = "Loading" }) {
  return (
    <div className={styles.root} role="status">
      <span className={styles.spinner} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

