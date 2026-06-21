import styles from "@/components/common/SegmentedFilter.module.scss";

export function SegmentedFilter({ options, value, onChange, label }) {
  return (
    <div className={styles.root} aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? styles.active : undefined}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
