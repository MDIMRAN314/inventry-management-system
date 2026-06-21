import { X } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { CustomerForm } from "@/features/customers/CustomerForm";
import styles from "@/features/customers/CustomerDialog.module.scss";

export function CustomerCreateDialog({
  isOpen,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialogWide} role="dialog" aria-modal="true">
        <div className={styles.header}>
          <h2>Add customer</h2>
          <IconButton
            label="Close add customer dialog"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>
        <CustomerForm
          isSubmitting={isSubmitting}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </section>
    </div>
  );
}
