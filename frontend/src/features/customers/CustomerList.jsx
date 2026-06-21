import { Eye, Trash2 } from "lucide-react";

import { IconButton } from "@/components/common/IconButton";
import { EmptyState } from "@/components/feedback/EmptyState";
import styles from "@/features/customers/CustomerList.module.scss";

export function CustomerList({
  customers,
  selectedIds,
  allSelected,
  onToggle,
  onToggleAll,
  onView,
  onDelete,
}) {
  if (!customers.length) {
    return <EmptyState title="No customers" description="Add your first customer." />;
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
                  aria-label="Select all visible customers"
                  checked={allSelected}
                  onChange={onToggleAll}
                />
              </th>
              <th>Name</th>
              <th>Company</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Location</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td className={styles.selectCell}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${customer.full_name}`}
                    checked={selectedIds.has(customer.id)}
                    onChange={() => onToggle(customer.id)}
                  />
                </td>
                <td>{customer.full_name}</td>
                <td>{customer.company_name || "-"}</td>
                <td>{customer.email}</td>
                <td>{customer.phone}</td>
                <td>{[customer.city, customer.country].filter(Boolean).join(", ") || "-"}</td>
                <td>
                  <div className={styles.actions}>
                    <IconButton
                      label={`View ${customer.full_name}`}
                      tooltip="View details"
                      icon={Eye}
                      onClick={() => onView(customer)}
                    />
                    <IconButton
                      label={`Delete ${customer.full_name}`}
                      tooltip="Delete customer"
                      icon={Trash2}
                      variant="danger"
                      onClick={() => onDelete(customer)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.cards}>
        {customers.map((customer) => (
          <article key={customer.id} className={styles.card}>
            <div className={styles.cardContent}>
              <input
                type="checkbox"
                aria-label={`Select ${customer.full_name}`}
                checked={selectedIds.has(customer.id)}
                onChange={() => onToggle(customer.id)}
              />
              <div>
                <h2>{customer.full_name}</h2>
                <p>{customer.company_name || "No company"}</p>
                <p>{customer.email}</p>
                <p>{customer.phone}</p>
                <p>{[customer.city, customer.country].filter(Boolean).join(", ")}</p>
              </div>
            </div>
            <div className={styles.actions}>
              <IconButton
                label={`View ${customer.full_name}`}
                tooltip="View details"
                icon={Eye}
                onClick={() => onView(customer)}
              />
              <IconButton
                label={`Delete ${customer.full_name}`}
                tooltip="Delete customer"
                icon={Trash2}
                variant="danger"
                onClick={() => onDelete(customer)}
              />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
