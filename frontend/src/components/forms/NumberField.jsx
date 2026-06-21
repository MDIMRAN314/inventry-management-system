import styles from "@/components/forms/Field.module.scss";

export function NumberField({ label, error, registration, className = "", ...props }) {
  return (
    <label className={`${styles.root} ${className}`}>
      <span>{label}</span>
      <input
        type="number"
        className={styles.control}
        aria-invalid={Boolean(error)}
        {...registration}
        {...props}
      />
      <span className={`${styles.error} ${!error ? styles.errorEmpty : ""}`}>
        {error?.message ?? "\u00a0"}
      </span>
    </label>
  );
}
