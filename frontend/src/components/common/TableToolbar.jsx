import { Search, SlidersHorizontal } from "lucide-react";

import styles from "@/components/common/TableToolbar.module.scss";

export function TableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search",
  resultCount,
  filters,
  children,
}) {
  return (
    <div className={styles.root}>
      <div className={styles.leftGroup}>
        <label className={styles.search}>
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
          />
        </label>
        {filters ? (
          <div className={styles.filters}>
            <SlidersHorizontal size={15} aria-hidden="true" />
            {filters}
          </div>
        ) : null}
      </div>
      <div className={styles.meta}>
        {typeof resultCount === "number" ? (
          <span>
            {resultCount} {resultCount === 1 ? "result" : "results"}
          </span>
        ) : null}
        {children}
      </div>
    </div>
  );
}
