import styles from "@/components/forms/Field.module.scss";

export function SelectField({
  label,
  error,
  registration,
  children,
  className = "",
  ...props
}) {
  return (
    <label className={`${styles.root} ${className}`}>
      <span>{label}</span>
      <select
        className={styles.control}
        aria-invalid={Boolean(error)}
        {...registration}
        {...props}
      >
        {children}
      </select>
      <span className={`${styles.error} ${!error ? styles.errorEmpty : ""}`}>
        {error?.message ?? "\u00a0"}
      </span>
    </label>
  );
}
