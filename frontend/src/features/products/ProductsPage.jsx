import { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Download,
  Plus,
  ReceiptText,
  Users,
  WalletCards,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { getApiError } from "@/api/apiError";
import {
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetCustomersQuery,
  useGetOrdersQuery,
  useGetProductsQuery,
  useUpdateProductMutation,
} from "@/api/inventoryApi";
import { useAppDispatch } from "@/app/hooks";
import { BulkActionBar } from "@/components/common/BulkActionBar";
import { Button } from "@/components/common/Button";
import { PaginationControls } from "@/components/common/PaginationControls";
import { SegmentedFilter } from "@/components/common/SegmentedFilter";
import { TableToolbar } from "@/components/common/TableToolbar";
import { Alert } from "@/components/feedback/Alert";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ProductCreateDialog } from "@/features/products/ProductCreateDialog";
import { ProductDetailsDialog } from "@/features/products/ProductDetailsDialog";
import { ProductEditDialog } from "@/features/products/ProductEditDialog";
import { ProductList } from "@/features/products/ProductList";
import {
  getProductStatus,
  productStatusOptions,
} from "@/features/products/productStatus";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { showToast } from "@/store/uiSlice";
import { downloadCsv } from "@/utils/csv";
import { formatCurrency } from "@/utils/formatters";
import styles from "@/features/products/ProductsPage.module.scss";

const productCsvColumns = [
  { header: "Name", getValue: (product) => product.name },
  { header: "SKU", getValue: (product) => product.sku },
  { header: "Category", getValue: (product) => product.category },
  { header: "Description", getValue: (product) => product.description },
  { header: "Price", getValue: (product) => product.price },
  { header: "Stock", getValue: (product) => product.quantity_in_stock },
  { header: "Reorder Level", getValue: (product) => product.reorder_level },
  { header: "Status", getValue: (product) => getProductStatus(product) },
];

function getInitialStatus(searchParams) {
  const status = searchParams.get("status");
  return productStatusOptions.some((option) => option.value === status)
    ? status
    : "all";
}

export function ProductsPage() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(() =>
    getInitialStatus(searchParams)
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const debouncedSearch = useDebouncedValue(search, 300);

  const {
    data: products = [],
    isLoading,
    isError,
    error,
  } = useGetProductsQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const { data: orders = [] } = useGetOrdersQuery();
  const [createProduct, createState] = useCreateProductMutation();
  const [updateProduct, updateState] = useUpdateProductMutation();
  const [deleteProduct, deleteState] = useDeleteProductMutation();

  const metrics = useMemo(() => {
    const totalRevenue = orders
      .filter((order) => order.status !== "CANCELLED")
      .reduce((total, order) => total + Number(order.total_amount), 0);

    return [
      {
        label: "Total products",
        value: products.length,
        icon: Boxes,
        tone: "metricProducts",
      },
      {
        label: "Total revenue",
        value: formatCurrency(totalRevenue),
        icon: WalletCards,
        tone: "metricRevenue",
      },
      {
        label: "Total orders",
        value: orders.length,
        icon: ReceiptText,
        tone: "metricOrders",
      },
      {
        label: "Customers",
        value: customers.length,
        icon: Users,
        tone: "metricCustomers",
      },
    ];
  }, [customers.length, orders, products.length]);

  const filteredProducts = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return products.filter((product) => {
      const matchesStatus =
        statusFilter === "all" || getProductStatus(product) === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [product.name, product.sku, product.category, product.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [debouncedSearch, products, statusFilter]);

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, page, pageSize]);

  const selectedProducts = useMemo(
    () => products.filter((product) => selectedIds.has(product.id)),
    [products, selectedIds]
  );

  const allVisibleSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((product) => selectedIds.has(product.id));

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, pageSize, statusFilter]);

  useEffect(() => {
    setSelectedIds((current) => {
      const productIds = new Set(products.map((product) => product.id));
      return new Set([...current].filter((id) => productIds.has(id)));
    });
  }, [products]);

  function handleStatusChange(nextStatus) {
    setStatusFilter(nextStatus);
    setSearchParams(nextStatus === "all" ? {} : { status: nextStatus });
  }

  function handleToggleProduct(productId) {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }

      return next;
    });
  }

  function handleToggleVisibleProducts() {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (allVisibleSelected) {
        paginatedProducts.forEach((product) => next.delete(product.id));
      } else {
        paginatedProducts.forEach((product) => next.add(product.id));
      }

      return next;
    });
  }

  function handleExportProducts(rows = filteredProducts) {
    downloadCsv("products.csv", productCsvColumns, rows);
  }

  async function handleBulkDelete() {
    try {
      await Promise.all(
        selectedProducts.map((product) => deleteProduct(product.id).unwrap())
      );
      dispatch(
        showToast({
          type: "success",
          message: `${selectedProducts.length} products deleted.`,
        })
      );
      setSelectedIds(new Set());
      setIsBulkDeleteOpen(false);
    } catch (deleteError) {
      setPageError(getApiError(deleteError).message);
    }
  }

  async function handleCreate(values) {
    const product = await createProduct(values).unwrap();
    setIsCreateOpen(false);
    dispatch(showToast({ type: "success", message: `${product.name} added.` }));
  }

  async function handleUpdate(id, values) {
    const product = await updateProduct({ id, ...values }).unwrap();
    setEditingProduct(null);
    dispatch(showToast({ type: "success", message: `${product.name} updated.` }));
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    try {
      await deleteProduct(deleteTarget.id).unwrap();
      dispatch(
        showToast({ type: "success", message: `${deleteTarget.name} deleted.` })
      );
      setDeleteTarget(null);
    } catch (deleteError) {
      setPageError(getApiError(deleteError).message);
    }
  }

  return (
    <main className="page">
      <div className="pageHeader">
        <div>
          <h1>Products</h1>
        </div>
        <Button icon={Plus} onClick={() => setIsCreateOpen(true)}>
          Add product
        </Button>
      </div>

      <div className={styles.layout}>
        <section className={styles.metrics} aria-label="Product overview">
          {metrics.map((metric) => {
            const Icon = metric.icon;

            return (
              <article
                key={metric.label}
                className={`${styles.metric} ${styles[metric.tone]}`}
              >
                <div>
                  <span>{metric.label}</span>
                  <strong>{metric.value}</strong>
                </div>
                <Icon size={18} aria-hidden="true" />
              </article>
            );
          })}
        </section>

        <section className={styles.panel}>
          <div className={styles.sectionHeader}>
            <h2>Product list</h2>
          </div>
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by product, SKU, category"
            resultCount={filteredProducts.length}
            filters={
              <SegmentedFilter
                label="Product status filter"
                options={productStatusOptions}
                value={statusFilter}
                onChange={handleStatusChange}
              />
            }
          >
            <Button
              size="sm"
              variant="secondary"
              icon={Download}
              iconOnlyOnCompact
              aria-label="Export products"
              onClick={() => handleExportProducts()}
              disabled={!filteredProducts.length}
            >
              Export
            </Button>
          </TableToolbar>

          <Alert>{pageError}</Alert>
          {isLoading ? <LoadingState label="Loading products" /> : null}
          {isError ? <Alert>{getApiError(error).message}</Alert> : null}
          {!isLoading && !isError ? (
            <>
              <ProductList
                products={paginatedProducts}
                selectedIds={selectedIds}
                allSelected={allVisibleSelected}
                onToggle={handleToggleProduct}
                onToggleAll={handleToggleVisibleProducts}
                onView={setViewingProduct}
                onEdit={setEditingProduct}
                onDelete={setDeleteTarget}
              />
              <PaginationControls
                page={page}
                pageSize={pageSize}
                totalItems={filteredProducts.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
              <BulkActionBar
                selectedCount={selectedProducts.length}
                isDeleting={deleteState.isLoading}
                onClear={() => setSelectedIds(new Set())}
                onExport={() => handleExportProducts(selectedProducts)}
                onDelete={() => setIsBulkDeleteOpen(true)}
              />
            </>
          ) : null}
        </section>
      </div>

      <ProductCreateDialog
        isOpen={isCreateOpen}
        isSubmitting={createState.isLoading}
        onSubmit={handleCreate}
        onClose={() => setIsCreateOpen(false)}
      />

      <ProductDetailsDialog
        product={viewingProduct}
        onClose={() => setViewingProduct(null)}
        onEdit={(product) => {
          setViewingProduct(null);
          setEditingProduct(product);
        }}
      />

      <ProductEditDialog
        product={editingProduct}
        isSubmitting={updateState.isLoading}
        onSubmit={handleUpdate}
        onClose={() => setEditingProduct(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete product"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.name}? Existing order history remains unchanged.`
            : ""
        }
        confirmLabel="Delete"
        isLoading={deleteState.isLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={isBulkDeleteOpen}
        title="Delete selected products"
        message={`Delete ${selectedProducts.length} selected products? Existing order history remains unchanged.`}
        confirmLabel="Delete selected"
        isLoading={deleteState.isLoading}
        onConfirm={handleBulkDelete}
        onClose={() => setIsBulkDeleteOpen(false)}
      />
    </main>
  );
}
