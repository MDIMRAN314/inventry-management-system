import { X } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { ProductForm } from "@/features/products/ProductForm";
import styles from "@/features/products/ProductEditDialog.module.scss";

export function ProductCreateDialog({ isOpen, isSubmitting, onSubmit, onClose }) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true">
        <div className={styles.header}>
          <h2>Add product</h2>
          <IconButton
            label="Close add product dialog"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>
        <ProductForm
          submitLabel="Add product"
          isSubmitting={isSubmitting}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </section>
    </div>
  );
}
