import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getApiError } from "@/api/apiError";
import { useCancelOrderMutation, useGetOrderQuery } from "@/api/inventoryApi";
import { Button } from "@/components/common/Button";
import { StatusPill } from "@/components/common/StatusPill";
import { Alert } from "@/components/feedback/Alert";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { LoadingState } from "@/components/feedback/LoadingState";
import { useAppDispatch } from "@/app/hooks";
import { showToast } from "@/store/uiSlice";
import { formatCurrency, formatDateTime } from "@/utils/formatters";
import styles from "@/features/orders/OrderDetailsPage.module.scss";

export function OrderDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pageError, setPageError] = useState("");
  const { data: order, isLoading, isError, error } = useGetOrderQuery(id);
  const [cancelOrder, cancelState] = useCancelOrderMutation();

  async function handleCancel() {
    try {
      await cancelOrder(id).unwrap();
      dispatch(showToast({ type: "success", message: "Order cancelled." }));
      setConfirmOpen(false);
    } catch (cancelError) {
      setPageError(getApiError(cancelError).message);
    }
  }

  return (
    <main className="page">
      <div className="pageHeader">
        <div>
          <h1>Order Details</h1>
          <p>{id}</p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/orders")}>
          Back to orders
        </Button>
      </div>

      {isLoading ? <LoadingState label="Loading order" /> : null}
      {isError ? <Alert>{getApiError(error).message}</Alert> : null}
      <Alert>{pageError}</Alert>

      {order ? (
        <section className={styles.panel}>
          <div className={styles.summary}>
            <div>
              <span>Customer</span>
              <strong>{order.customer?.full_name ?? "-"}</strong>
              <p>{order.customer?.email ?? "-"}</p>
            </div>
            <div className={styles.statusSummary}>
              <span>Status</span>
              <StatusPill status={order.status} className={styles.statusPill} />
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
            <h2>Items</h2>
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

          {order.status === "CREATED" ? (
            <div className={styles.actions}>
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                Cancel order
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Cancel order"
        message="Cancel this order and restore product stock?"
        confirmLabel="Cancel order"
        isLoading={cancelState.isLoading}
        onConfirm={handleCancel}
        onClose={() => setConfirmOpen(false)}
      />
    </main>
  );
}
