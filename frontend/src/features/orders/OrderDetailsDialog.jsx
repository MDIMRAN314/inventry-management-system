import { Ban, X } from "lucide-react";

import { Button } from "@/components/common/Button";
import { IconButton } from "@/components/common/IconButton";
import { StatusPill } from "@/components/common/StatusPill";
import { formatCurrency, formatDateTime } from "@/utils/formatters";
import styles from "@/features/orders/OrderDialog.module.scss";

export function OrderDetailsDialog({ order, onCancel, onClose }) {
  if (!order) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialogWide} role="dialog" aria-modal="true">
        <div className={styles.header}>
          <div>
            <span>Order details</span>
            <h2>Order {order.id.slice(0, 8)}</h2>
          </div>
          <IconButton
            label="Close order details"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>

        <div className={styles.scrollBody}>
          <div className={styles.summary}>
            <div>
              <span>Customer</span>
              <strong>{order.customer?.full_name ?? "-"}</strong>
              <p>{order.customer?.email ?? "-"}</p>
            </div>
            <div className={styles.statusSummary}>
              <span>Status</span>
              <StatusPill status={order.status} />
            </div>
            <div>
              <span>Total</span>
              <strong>{formatCurrency(order.total_amount)}</strong>
            </div>
            <div>
              <span>Created</span>
              <strong>{formatDateTime(order.created_at)}</strong>
            </div>
          </div>

          <div className={styles.items}>
            <h3>Items</h3>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Unit price</th>
                    <th>Quantity</th>
                    <th>Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items?.map((item) => (
                    <tr key={item.id}>
                      <td>{item.product_name_snapshot}</td>
                      <td>{item.sku_snapshot}</td>
                      <td>{formatCurrency(item.unit_price)}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {order.status === "CREATED" ? (
            <Button variant="danger" icon={Ban} onClick={() => onCancel(order)}>
              Cancel order
            </Button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
