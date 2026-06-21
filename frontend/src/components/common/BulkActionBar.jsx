import { Download, Trash2, X } from "lucide-react";

import { Button } from "@/components/common/Button";
import styles from "@/components/common/BulkActionBar.module.scss";

export function BulkActionBar({
  selectedCount,
  onClear,
  onDelete,
  onExport,
  isDeleting = false,
  destructiveLabel = "Delete",
  destructiveIcon: DestructiveIcon = Trash2,
}) {
  if (!selectedCount) {
    return null;
  }

  return (
    <div className={styles.root} role="status">
      <strong>{selectedCount} selected</strong>
      <Button size="sm" variant="secondary" icon={Download} onClick={onExport}>
        Export
      </Button>
      <Button
        size="sm"
        variant="danger"
        icon={DestructiveIcon}
        isLoading={isDeleting}
        onClick={onDelete}
      >
        {destructiveLabel}
      </Button>
      <button
        type="button"
        className={styles.close}
        aria-label="Clear selection"
        onClick={onClear}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
