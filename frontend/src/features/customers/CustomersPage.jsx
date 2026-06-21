import { useEffect, useMemo, useState } from "react";
import { Download, Plus } from "lucide-react";

import { getApiError } from "@/api/apiError";
import {
  useCreateCustomerMutation,
  useDeleteCustomerMutation,
  useGetCustomersQuery,
} from "@/api/inventoryApi";
import { BulkActionBar } from "@/components/common/BulkActionBar";
import { Button } from "@/components/common/Button";
import { Alert } from "@/components/feedback/Alert";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { LoadingState } from "@/components/feedback/LoadingState";
import { PaginationControls } from "@/components/common/PaginationControls";
import { SegmentedFilter } from "@/components/common/SegmentedFilter";
import { TableToolbar } from "@/components/common/TableToolbar";
import { CustomerCreateDialog } from "@/features/customers/CustomerCreateDialog";
import { CustomerDetailsDialog } from "@/features/customers/CustomerDetailsDialog";
import { CustomerList } from "@/features/customers/CustomerList";
import { useAppDispatch } from "@/app/hooks";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { showToast } from "@/store/uiSlice";
import { downloadCsv } from "@/utils/csv";
import styles from "@/features/customers/CustomersPage.module.scss";

const customerFilterOptions = [
  { value: "all", label: "All" },
  { value: "with_company", label: "With company" },
  { value: "without_company", label: "No company" },
  { value: "with_location", label: "With location" },
];

const customerCsvColumns = [
  { header: "Full Name", getValue: (customer) => customer.full_name },
  { header: "Company", getValue: (customer) => customer.company_name },
  { header: "Email", getValue: (customer) => customer.email },
  { header: "Phone", getValue: (customer) => customer.phone },
  { header: "Address", getValue: (customer) => customer.address_line },
  { header: "City", getValue: (customer) => customer.city },
  { header: "Country", getValue: (customer) => customer.country },
];

export function CustomersPage() {
  const dispatch = useAppDispatch();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: customers = [], isLoading, isError, error } = useGetCustomersQuery();
  const [createCustomer, createState] = useCreateCustomerMutation();
  const [deleteCustomer, deleteState] = useDeleteCustomerMutation();
  const filteredCustomers = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return customers.filter((customer) => {
      if (filter === "with_company" && !customer.company_name) {
        return false;
      }

      if (filter === "without_company" && customer.company_name) {
        return false;
      }

      if (filter === "with_location" && !customer.city && !customer.country) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [
        customer.full_name,
        customer.email,
        customer.phone,
        customer.company_name,
        customer.city,
        customer.country,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [customers, debouncedSearch, filter]);
  const paginatedCustomers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, page, pageSize]);
  const selectedCustomers = useMemo(
    () => customers.filter((customer) => selectedIds.has(customer.id)),
    [customers, selectedIds]
  );
  const allVisibleSelected =
    paginatedCustomers.length > 0 &&
    paginatedCustomers.every((customer) => selectedIds.has(customer.id));

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filter, pageSize]);

  useEffect(() => {
    setSelectedIds((current) => {
      const customerIds = new Set(customers.map((customer) => customer.id));
      return new Set([...current].filter((id) => customerIds.has(id)));
    });
  }, [customers]);

  function handleToggleCustomer(customerId) {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (next.has(customerId)) {
        next.delete(customerId);
      } else {
        next.add(customerId);
      }

      return next;
    });
  }

  function handleToggleVisibleCustomers() {
    setSelectedIds((current) => {
      const next = new Set(current);

      if (allVisibleSelected) {
        paginatedCustomers.forEach((customer) => next.delete(customer.id));
      } else {
        paginatedCustomers.forEach((customer) => next.add(customer.id));
      }

      return next;
    });
  }

  function handleExportCustomers(rows = filteredCustomers) {
    downloadCsv("customers.csv", customerCsvColumns, rows);
  }

  async function handleCreate(values) {
    const customer = await createCustomer(values).unwrap();
    dispatch(
      showToast({ type: "success", message: `${customer.full_name} added.` })
    );
    setIsCreateOpen(false);
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    try {
      await deleteCustomer(deleteTarget.id).unwrap();
      dispatch(
        showToast({ type: "success", message: `${deleteTarget.full_name} deleted.` })
      );
      setDeleteTarget(null);
    } catch (deleteError) {
      setPageError(getApiError(deleteError).message);
    }
  }

  async function handleBulkDelete() {
    try {
      await Promise.all(
        selectedCustomers.map((customer) => deleteCustomer(customer.id).unwrap())
      );
      dispatch(
        showToast({
          type: "success",
          message: `${selectedCustomers.length} customers deleted.`,
        })
      );
      setSelectedIds(new Set());
      setIsBulkDeleteOpen(false);
    } catch (deleteError) {
      setPageError(getApiError(deleteError).message);
    }
  }

  return (
    <main className="page">
      <div className="pageHeader">
        <div>
          <h1>Customers</h1>
        </div>
        <Button icon={Plus} onClick={() => setIsCreateOpen(true)}>
          Add customer
        </Button>
      </div>

      <div className={styles.layout}>
        <section className={styles.panel}>
          <h2>Customer list</h2>
          <TableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by name, email, or phone"
            resultCount={filteredCustomers.length}
            filters={
              <SegmentedFilter
                label="Customer filter"
                options={customerFilterOptions}
                value={filter}
                onChange={setFilter}
              />
            }
          >
            <Button
              size="sm"
              variant="secondary"
              icon={Download}
              iconOnlyOnCompact
              aria-label="Export customers"
              onClick={() => handleExportCustomers()}
              disabled={!filteredCustomers.length}
            >
              Export
            </Button>
          </TableToolbar>
          <Alert>{pageError}</Alert>
          {isLoading ? <LoadingState label="Loading customers" /> : null}
          {isError ? <Alert>{getApiError(error).message}</Alert> : null}
          {!isLoading && !isError ? (
            <>
              <CustomerList
                customers={paginatedCustomers}
                selectedIds={selectedIds}
                allSelected={allVisibleSelected}
                onToggle={handleToggleCustomer}
                onToggleAll={handleToggleVisibleCustomers}
                onView={setViewingCustomer}
                onDelete={setDeleteTarget}
              />
              <PaginationControls
                page={page}
                pageSize={pageSize}
                totalItems={filteredCustomers.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
              <BulkActionBar
                selectedCount={selectedCustomers.length}
                isDeleting={deleteState.isLoading}
                onClear={() => setSelectedIds(new Set())}
                onExport={() => handleExportCustomers(selectedCustomers)}
                onDelete={() => setIsBulkDeleteOpen(true)}
              />
            </>
          ) : null}
        </section>
      </div>

      <CustomerCreateDialog
        isOpen={isCreateOpen}
        isSubmitting={createState.isLoading}
        onSubmit={handleCreate}
        onClose={() => setIsCreateOpen(false)}
      />

      <CustomerDetailsDialog
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete customer"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.full_name}? Existing order history remains unchanged.`
            : ""
        }
        confirmLabel="Delete"
        isLoading={deleteState.isLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={isBulkDeleteOpen}
        title="Delete selected customers"
        message={`Delete ${selectedCustomers.length} selected customers? Existing order history remains unchanged.`}
        confirmLabel="Delete selected"
        isLoading={deleteState.isLoading}
        onConfirm={handleBulkDelete}
        onClose={() => setIsBulkDeleteOpen(false)}
      />
    </main>
  );
}
