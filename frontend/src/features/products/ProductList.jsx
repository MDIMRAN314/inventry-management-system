import { Edit2, Eye, Trash2 } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { IconButton } from "@/components/common/IconButton";
import { EmptyState } from "@/components/feedback/EmptyState";
import {
  getProductStatus,
  getProductStatusLabel,
} from "@/features/products/productStatus";
import { formatCurrency } from "@/utils/formatters";
import styles from "@/features/products/ProductList.module.scss";

function stockBadge(product) {
  const status = getProductStatus(product);

  if (status === "out_of_stock") {
    return <Badge tone="danger">{getProductStatusLabel(status)}</Badge>;
  }

  if (status === "low_stock") {
    return <Badge tone="warning">{getProductStatusLabel(status)}</Badge>;
  }

  return <Badge tone="success">{getProductStatusLabel(status)}</Badge>;
}

export function ProductList({
  products,
  selectedIds,
  allSelected,
  onToggle,
  onToggleAll,
  onView,
  onEdit,
  onDelete,
}) {
  if (!products.length) {
    return <EmptyState title="No products" description="Add your first product." />;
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
                  aria-label="Select all visible products"
                  checked={allSelected}
                  onChange={onToggleAll}
                />
              </th>
              <th>Product</th>
              <th>Category</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td className={styles.selectCell}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${product.name}`}
                    checked={selectedIds.has(product.id)}
                    onChange={() => onToggle(product.id)}
                  />
                </td>
                <td>
                  <div className={styles.productCell}>
                    <strong>{product.name}</strong>
                    <span>{product.description || "No description"}</span>
                  </div>
                </td>
                <td>{product.category || "-"}</td>
                <td>{product.sku}</td>
                <td>{formatCurrency(product.price)}</td>
                <td>
                  <div className={styles.stockCell}>
                    <strong>{product.quantity_in_stock}</strong>
                    <span>Reorder at {product.reorder_level ?? 5}</span>
                  </div>
                </td>
                <td>{stockBadge(product)}</td>
                <td>
                  <div className={styles.actions}>
                    <IconButton
                      label={`View ${product.name}`}
                      tooltip="View details"
                      icon={Eye}
                      onClick={() => onView(product)}
                    />
                    <IconButton
                      label={`Edit ${product.name}`}
                      tooltip="Edit product"
                      icon={Edit2}
                      onClick={() => onEdit(product)}
                    />
                    <IconButton
                      label={`Delete ${product.name}`}
                      tooltip="Delete product"
                      icon={Trash2}
                      variant="danger"
                      onClick={() => onDelete(product)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.cards}>
        {products.map((product) => (
          <article key={product.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <input
                type="checkbox"
                aria-label={`Select ${product.name}`}
                checked={selectedIds.has(product.id)}
                onChange={() => onToggle(product.id)}
              />
              <div>
                <h2>{product.name}</h2>
                <p>{product.sku}</p>
                <p>{product.category || "Uncategorized"}</p>
              </div>
            </div>
            <dl>
              <div>
                <dt>Price</dt>
                <dd>{formatCurrency(product.price)}</dd>
              </div>
              <div>
                <dt>Stock</dt>
                <dd>
                  {product.quantity_in_stock}
                  <span>Reorder at {product.reorder_level ?? 5}</span>
                </dd>
              </div>
            </dl>
            <div className={styles.cardFooter}>
              {stockBadge(product)}
              <div className={styles.actions}>
                <IconButton
                  label={`View ${product.name}`}
                  tooltip="View details"
                  icon={Eye}
                  onClick={() => onView(product)}
                />
                <IconButton
                  label={`Edit ${product.name}`}
                  tooltip="Edit product"
                  icon={Edit2}
                  onClick={() => onEdit(product)}
                />
                <IconButton
                  label={`Delete ${product.name}`}
                  tooltip="Delete product"
                  icon={Trash2}
                  variant="danger"
                  onClick={() => onDelete(product)}
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
