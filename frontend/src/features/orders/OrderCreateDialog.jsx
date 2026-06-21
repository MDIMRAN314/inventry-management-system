import { X } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { Alert } from "@/components/feedback/Alert";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { OrderForm } from "@/features/orders/OrderForm";
import styles from "@/features/orders/OrderDialog.module.scss";

export function OrderCreateDialog({
  isOpen,
  customers,
  products,
  isLoading,
  errorMessage,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  if (!isOpen) {
    return null;
  }

  const isSetupIncomplete = !isLoading && !errorMessage && (!customers.length || !products.length);
  const isReady = !isLoading && !errorMessage && customers.length && products.length;

  return (
    <div className={styles.backdrop} role="presentation">
      <section
        className={`${styles.dialogWide} ${styles.formDialog}`}
        role="dialog"
        aria-modal="true"
      >
        <div className={styles.header}>
          <h2>Create order</h2>
          <IconButton
            label="Close create order dialog"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>

        <div className={styles.dialogBody}>
          {isLoading ? <LoadingState label="Loading order data" /> : null}
          {errorMessage ? <Alert>{errorMessage}</Alert> : null}
          {isSetupIncomplete ? (
            <EmptyState
              title="Order setup incomplete"
              description="Add at least one customer and one product before creating an order."
            />
          ) : null}
          {isReady ? (
            <OrderForm
              customers={customers}
              products={products}
              isSubmitting={isSubmitting}
              onSubmit={onSubmit}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
