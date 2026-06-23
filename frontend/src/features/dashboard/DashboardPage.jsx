import { AlertTriangle, Boxes, ReceiptText, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { getApiError } from "@/api/apiError";
import { useGetDashboardSummaryQuery } from "@/api/inventoryApi";
import { Badge } from "@/components/common/Badge";
import { Alert } from "@/components/feedback/Alert";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import styles from "@/features/dashboard/DashboardPage.module.scss";

export function DashboardPage() {
  const { data, isLoading, isError, error } = useGetDashboardSummaryQuery();
  const lowStockProducts = data?.low_stock_products ?? [];

  return (
    <main className="page">
      <div className="pageHeader">
        <div>
          <h1>Dashboard</h1>
        </div>
      </div>

      {isLoading ? <LoadingState label="Loading dashboard" /> : null}
      {isError ? <Alert>{getApiError(error).message}</Alert> : null}
      {data ? (
        <div className={styles.layout}>
          <section className={styles.summaryGrid}>
            <article className={`${styles.metric} ${styles.metricProducts}`}>
              <div className={styles.metricHeader}>
                <span>Total products</span>
                <Boxes size={20} aria-hidden="true" />
              </div>
              <strong>{data.total_products}</strong>
            </article>
            <article className={`${styles.metric} ${styles.metricCustomers}`}>
              <div className={styles.metricHeader}>
                <span>Total customers</span>
                <Users size={20} aria-hidden="true" />
              </div>
              <strong>{data.total_customers}</strong>
            </article>
            <article className={`${styles.metric} ${styles.metricOrders}`}>
              <div className={styles.metricHeader}>
                <span>Total orders</span>
                <ReceiptText size={20} aria-hidden="true" />
              </div>
              <strong>{data.total_orders}</strong>
            </article>
            <article className={`${styles.metric} ${styles.metricLowStock}`}>
              <div className={styles.metricHeader}>
                <span>Low stock</span>
                <AlertTriangle size={20} aria-hidden="true" />
              </div>
              <strong>{lowStockProducts.length}</strong>
            </article>
          </section>

          <section className={styles.panel}>
            <div className={styles.sectionHeader}>
              <h2>Low stock products</h2>
              <Badge tone={lowStockProducts.length ? "warning" : "success"}>
                {lowStockProducts.length}
              </Badge>
            </div>

            {lowStockProducts.length ? (
              <div className={styles.lowStockList}>
                {lowStockProducts.map((product) => (
                  <Link
                    key={product.id}
                    className={styles.lowStockItem}
                    to={`/products?status=low_stock`}
                  >
                    <div className={styles.lowStockTopRow}>
                      <h3>{product.name}</h3>
                      <p>
                        {product.sku}
                        {product.category ? ` - ${product.category}` : ""}
                      </p>
                    </div>
                    <div className={styles.lowStockBottomRow}>
                      <span>
                        {`Stock is at or below reorder level (${product.reorder_level ?? 5})`}
                      </span>
                      <strong>{product.quantity_in_stock}</strong>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState title="No low stock products" />
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
