import { X } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { ProductForm } from "@/features/products/ProductForm";
import styles from "@/features/products/ProductEditDialog.module.scss";

export function ProductEditDialog({
  product,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  if (!product) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true">
        <div className={styles.header}>
          <h2>Edit product</h2>
          <IconButton
            label="Close edit product dialog"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>
        <ProductForm
          initialValues={{
            name: product.name,
            sku: product.sku,
            category: product.category ?? "",
            description: product.description ?? "",
            price: product.price,
            quantity_in_stock: product.quantity_in_stock,
            reorder_level: product.reorder_level,
          }}
          submitLabel="Update product"
          isSubmitting={isSubmitting}
          onSubmit={(values) => onSubmit(product.id, values)}
          onCancel={onClose}
        />
      </section>
    </div>
  );
}
