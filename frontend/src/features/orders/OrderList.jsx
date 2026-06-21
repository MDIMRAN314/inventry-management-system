import { Ban, Eye } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { StatusPill } from "@/components/common/StatusPill";
import { EmptyState } from "@/components/feedback/EmptyState";
import { formatCurrency, formatDateTime } from "@/utils/formatters";
import styles from "@/features/orders/OrderList.module.scss";

export function OrderList({
  orders,
  selectedIds,
  allSelected,
  onToggle,
  onToggleAll,
  onView,
  onCancel,
}) {
  if (!orders.length) {
    return <EmptyState title="No orders" description="Create the first order." />;
  }

  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.selectCell}>
                <input
                  type="checkbox"
                  aria-label="Select all visible orders"
                  checked={allSelected}
                  onChange={onToggleAll}
                />
              </th>
              <th>Order</th>
              <th>Customer</th>
              <th>Status</th>
              <th>Total</th>
              <th>Created</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className={styles.selectCell}>
                  <input
                    type="checkbox"
                    aria-label={`Select order ${order.id.slice(0, 8)}`}
                    checked={selectedIds.has(order.id)}
                    onChange={() => onToggle(order.id)}
                  />
                </td>
                <td>{order.id.slice(0, 8)}</td>
                <td>{order.customer?.full_name ?? "-"}</td>
                <td>
                  <StatusPill status={order.status} />
                </td>
                <td>{formatCurrency(order.total_amount)}</td>
                <td>{formatDateTime(order.created_at)}</td>
                <td>
                  <div className={styles.actions}>
                    <IconButton
                      label="View order details"
                      tooltip="View details"
                      icon={Eye}
                      onClick={() => onView(order)}
                    />
                    {order.status === "CREATED" ? (
                      <IconButton
                        label="Cancel order"
                        icon={Ban}
                        variant="danger"
                        onClick={() => onCancel(order)}
                      />
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.cards}>
        {orders.map((order) => (
          <article key={order.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitle}>
                <input
                  type="checkbox"
                  aria-label={`Select order ${order.id.slice(0, 8)}`}
                  checked={selectedIds.has(order.id)}
                  onChange={() => onToggle(order.id)}
                />
                <div>
                  <h2>Order {order.id.slice(0, 8)}</h2>
                  <p>{order.customer?.full_name ?? "-"}</p>
                </div>
              </div>
              <StatusPill status={order.status} />
            </div>
            <dl>
              <div>
                <dt>Total</dt>
                <dd>{formatCurrency(order.total_amount)}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDateTime(order.created_at)}</dd>
              </div>
            </dl>
            <div className={styles.cardActions}>
              <button
                type="button"
                className={styles.detailsLink}
                onClick={() => onView(order)}
              >
                View details
              </button>
              {order.status === "CREATED" ? (
                <IconButton
                  label="Cancel order"
                  icon={Ban}
                  variant="danger"
                  onClick={() => onCancel(order)}
                />
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
