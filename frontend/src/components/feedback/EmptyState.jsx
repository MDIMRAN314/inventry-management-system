import styles from "@/components/feedback/EmptyState.module.scss";

export function EmptyState({ title, description, action }) {
  return (
    <section className={styles.root}>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </section>
  );
}

