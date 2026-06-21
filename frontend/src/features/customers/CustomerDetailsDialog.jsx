import { X } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { formatDateTime } from "@/utils/formatters";
import styles from "@/features/customers/CustomerDialog.module.scss";

function display(value) {
  return value || "-";
}

export function CustomerDetailsDialog({ customer, onClose }) {
  if (!customer) {
    return null;
  }

  const location = [customer.city, customer.country].filter(Boolean).join(", ");

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true">
        <div className={styles.header}>
          <div>
            <span>Customer details</span>
            <h2>{customer.full_name}</h2>
          </div>
          <IconButton
            label="Close customer details"
            tooltip="Close"
            icon={X}
            onClick={onClose}
          />
        </div>

        <div className={styles.dialogBody}>
          <div className={styles.summary}>
            <div>
              <span>Email</span>
              <strong>{customer.email}</strong>
            </div>
            <div>
              <span>Phone</span>
              <strong>{customer.phone}</strong>
            </div>
            <div>
              <span>Company</span>
              <strong>{display(customer.company_name)}</strong>
            </div>
          </div>

          <dl className={styles.details}>
            <div className={styles.fullRow}>
              <dt>Address</dt>
              <dd>{display(customer.address_line)}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{display(location)}</dd>
            </div>
            <div>
              <dt>Country</dt>
              <dd>{display(customer.country)}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(customer.created_at)}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{formatDateTime(customer.updated_at)}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryAction}
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
