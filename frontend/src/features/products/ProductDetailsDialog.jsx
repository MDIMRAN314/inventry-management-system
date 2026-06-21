import { X } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { IconButton } from "@/components/common/IconButton";
import {
  getProductStatus,
  getProductStatusLabel,
} from "@/features/products/productStatus";
import { formatCurrency, formatDateTime } from "@/utils/formatters";
import styles from "@/features/products/ProductDetailsDialog.module.scss";

function statusBadge(product) {
  const status = getProductStatus(product);

  if (status === "out_of_stock") {
    return (
      <Badge tone="danger" className={styles.statusBadge}>
        {getProductStatusLabel(status)}
      </Badge>
    );
  }

  if (status === "low_stock") {
    return (
      <Badge tone="warning" className={styles.statusBadge}>
        {getProductStatusLabel(status)}
      </Badge>
    );
  }

  return (
    <Badge tone="success" className={styles.statusBadge}>
      {getProductStatusLabel(status)}
    </Badge>
  );
}

export function ProductDetailsDialog({ product, onClose, onEdit }) {
  if (!product) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true">
        <div className={styles.header}>
          <div>
            <span>Product details</span>
            <h2>{product.name}</h2>
          </div>
          <IconButton
            label="Close product details"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>

        <div className={styles.dialogBody}>
          <div className={styles.summary}>
            <div>
              <span>SKU</span>
              <strong>{product.sku}</strong>
            </div>
            <div>
              <span>Status</span>
              {statusBadge(product)}
            </div>
            <div>
              <span>Price</span>
              <strong>{formatCurrency(product.price)}</strong>
            </div>
          </div>

          <dl className={styles.details}>
            <div>
              <dt>Category</dt>
              <dd>{product.category || "-"}</dd>
            </div>
            <div>
              <dt>Quantity in stock</dt>
              <dd>{product.quantity_in_stock}</dd>
            </div>
            <div>
              <dt>Reorder level</dt>
              <dd>{product.reorder_level ?? 5}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(product.created_at)}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{formatDateTime(product.updated_at)}</dd>
            </div>
            <div className={styles.fullRow}>
              <dt>Description</dt>
              <dd>{product.description || "No description"}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={onClose}
          >
            Close
          </button>
          <button
            type="button"
            className={styles.primaryAction}
            onClick={() => onEdit(product)}
          >
            Edit product
          </button>
        </div>
      </section>
    </div>
  );
}
