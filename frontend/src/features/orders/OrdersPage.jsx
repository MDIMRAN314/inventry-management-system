import { useEffect, useMemo, useState } from "react";
import { Ban, Download, Plus } from "lucide-react";

import { getApiError } from "@/api/apiError";
import {
  useCancelOrderMutation,
  useCreateOrderMutation,
  useGetCustomersQuery,
  useGetOrdersQuery,
  useGetProductsQuery,
} from "@/api/inventoryApi";
import { BulkActionBar } from "@/components/common/BulkActionBar";
import { Button } from "@/components/common/Button";
import { Alert } from "@/components/feedback/Alert";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { LoadingState } from "@/components/feedback/LoadingState";
import { PaginationControls } from "@/components/common/PaginationControls";
import { SegmentedFilter } from "@/components/common/SegmentedFilter";
import { TableToolbar } from "@/components/common/TableToolbar";
import { OrderCreateDialog } from "@/features/orders/OrderCreateDialog";
import { OrderDetailsDialog } from "@/features/orders/OrderDetailsDialog";
import { OrderList } from "@/features/orders/OrderList";
import { useAppDispatch } from "@/app/hooks";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { showToast } from "@/store/uiSlice";
import { downloadCsv } from "@/utils/csv";
import styles from "@/features/orders/OrdersPage.module.scss";

const orderFilterOptions = [
  { value: "all", label: "All" },
  { value: "CREATED", label: "Created" },
  { value: "CANCELLED", label: "Cancelled" },
];

const orderCsvColumns = [
  { header: "Order ID", getValue: (order) => order.id },
  { header: "Customer", getValue: (order) => order.customer?.full_name },
  { header: "Customer Email", getValue: (order) => order.customer?.email },
  { header: "Status", getValue: (order) => order.status },
  { header: "Total", getValue: (order) => order.total_amount },
  { header: "Created At", getValue: (order) => order.created_at },
];

export function OrdersPage() {
  const dispatch = useAppDispatch();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isBulkCancelOpen, setIsBulkCancelOpen] = useState(false);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const debouncedSearch = useDebouncedValue(search, 300);
  const { data: orders = [], isLoading, isError, error } = useGetOrdersQuery();
  const {
    data: customers = [],
    isLoading: customersLoading,
    isError: customersError,
    error: customerLoadError,
  } = useGetCustomersQuery(undefined, { skip: !isCreateOpen });
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    error: productLoadError,
  } = useGetProductsQuery(undefined, { skip: !isCreateOpen });
  const [createOrder, createState] = useCreateOrderMutation();
  const [cancelOrder, cancelState] = useCancelOrderMutation();
  const orderDataLoading = customersLoading || productsLoading;
  const orderDataError = customersError || productsError;
  const orderDataErrorMessage = orderDataError
    ? getApiError(customerLoadError ?? productLoadError).message
    : "";
  const filteredOrders = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [order.id, order.status, order.customer?.full_name, order.customer?.email]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [debouncedSearch, orders, statusFilter]);
  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, page, pageSize]);
  const selectedOrders = useMemo(
    () => orders.filter((order) => selectedIds.has(order.id)),
    [orders, selectedIds]
  );
  const selectedCancelableOrders = useMemo(
    () => selectedOrders.filter((order) => order.status === "CREATED"),
    [selectedOrders]
  );
  const allVisibleSelected =
    paginatedOrders.length > 0 &&
    paginatedOrders.every((order) => selectedIds.has(order.id));

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, pageSize, statusFilter]);

  useEffect(() => {
    setSelectedIds((current) => {
      const orderIds = new Set(orders.map((order) => order.id));
      return new Set([...current].filter((id) => orderIds.has(id)));
    });
  }, [orders]);

  function handleToggleOrder(orderId) {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }

      return next;
    });
  }

  function handleToggleVisibleOrders() {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (allVisibleSelected) {
        paginatedOrders.forEach((order) => next.delete(order.id));
      } else {
        paginatedOrders.forEach((order) => next.add(order.id));
      }

      return next;
    });
  }

  function handleExportOrders(rows = filteredOrders) {
    downloadCsv("orders.csv", orderCsvColumns, rows);
  }

  async function handleCreateOrder(values) {
    await createOrder(values).unwrap();
    dispatch(showToast({ type: "success", message: "Order created." }));
    setIsCreateOpen(false);
  }

  async function handleCancel() {
    if (!cancelTarget) {
      return;
    }

    try {
      await cancelOrder(cancelTarget.id).unwrap();
      dispatch(showToast({ type: "success", message: "Order cancelled." }));
      setViewingOrder((current) =>
        current?.id === cancelTarget.id ? null : current
      );
      setCancelTarget(null);
    } catch (cancelError) {
      setPageError(getApiError(cancelError).message);
    }
  }

  async function handleBulkCancel() {
    if (!selectedCancelableOrders.length) {
      setPageError("Select at least one created order to cancel.");
      setIsBulkCancelOpen(false);
      return;
    }

    try {
      await Promise.all(
        selectedCancelableOrders.map((order) => cancelOrder(order.id).unwrap())
      );
      dispatch(
        showToast({
          type: "success",
          message: `${selectedCancelableOrders.length} orders cancelled.`,
        })
      );
      setSelectedIds(new Set());
      setIsBulkCancelOpen(false);
    } catch (cancelError) {
      setPageError(getApiError(cancelError).message);
    }
  }

  return (
    <main className="page">
      <div className="pageHeader">
        <div>
          <h1>Orders</h1>
        </div>
        <Button icon={Plus} onClick={() => setIsCreateOpen(true)}>
          Create order
        </Button>
      </div>

      <section className={styles.panel}>
        <TableToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by order, customer, or status"
          resultCount={filteredOrders.length}
          filters={
            <SegmentedFilter
              label="Order status filter"
              options={orderFilterOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          }
        >
          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            iconOnlyOnCompact
            aria-label="Export orders"
            onClick={() => handleExportOrders()}
            disabled={!filteredOrders.length}
          >
            Export
          </Button>
        </TableToolbar>
        <Alert>{pageError}</Alert>
        {isLoading ? <LoadingState label="Loading orders" /> : null}
        {isError ? <Alert>{getApiError(error).message}</Alert> : null}
        {!isLoading && !isError ? (
          <>
            <OrderList
              orders={paginatedOrders}
              selectedIds={selectedIds}
              allSelected={allVisibleSelected}
              onToggle={handleToggleOrder}
              onToggleAll={handleToggleVisibleOrders}
              onView={setViewingOrder}
              onCancel={setCancelTarget}
            />
            <PaginationControls
              page={page}
              pageSize={pageSize}
              totalItems={filteredOrders.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
            <BulkActionBar
              selectedCount={selectedOrders.length}
              destructiveLabel="Cancel"
              destructiveIcon={Ban}
              isDeleting={cancelState.isLoading}
              onClear={() => setSelectedIds(new Set())}
              onExport={() => handleExportOrders(selectedOrders)}
              onDelete={() => setIsBulkCancelOpen(true)}
            />
          </>
        ) : null}
      </section>

      <OrderCreateDialog
        isOpen={isCreateOpen}
        customers={customers}
        products={products}
        isLoading={orderDataLoading}
        errorMessage={orderDataErrorMessage}
        isSubmitting={createState.isLoading}
        onSubmit={handleCreateOrder}
        onClose={() => setIsCreateOpen(false)}
      />

      <OrderDetailsDialog
        order={viewingOrder}
        onCancel={setCancelTarget}
        onClose={() => setViewingOrder(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel order"
        message="Cancel this order and restore product stock?"
        confirmLabel="Cancel order"
        isLoading={cancelState.isLoading}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
      />

      <ConfirmDialog
        isOpen={isBulkCancelOpen}
        title="Cancel selected orders"
        message={`Cancel ${selectedCancelableOrders.length} created orders and restore product stock? Already cancelled orders will be ignored.`}
        confirmLabel="Cancel selected"
        isLoading={cancelState.isLoading}
        onConfirm={handleBulkCancel}
        onClose={() => setIsBulkCancelOpen(false)}
      />
    </main>
  );
}
