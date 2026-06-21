import { useNavigate } from "react-router-dom";

import {
  useCreateOrderMutation,
  useGetCustomersQuery,
  useGetProductsQuery,
} from "@/api/inventoryApi";
import { Alert } from "@/components/feedback/Alert";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { OrderForm } from "@/features/orders/OrderForm";
import { useAppDispatch } from "@/app/hooks";
import { showToast } from "@/store/uiSlice";
import { getApiError } from "@/api/apiError";
import styles from "@/features/orders/OrderCreatePage.module.scss";

export function OrderCreatePage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const {
    data: customers = [],
    isLoading: customersLoading,
    isError: customersError,
    error: customerLoadError,
  } = useGetCustomersQuery();
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    error: productLoadError,
  } = useGetProductsQuery();
  const [createOrder, createState] = useCreateOrderMutation();

  const isLoading = customersLoading || productsLoading;
  const isError = customersError || productsError;

  async function handleCreate(values) {
    const order = await createOrder(values).unwrap();
    dispatch(showToast({ type: "success", message: "Order created." }));
    navigate(`/orders/${order.id}`);
  }

  return (
    <main className="page">
      <div className="pageHeader">
        <div>
          <h1>Create Order</h1>
        </div>
      </div>

      <section className={styles.panel}>
        {isLoading ? <LoadingState label="Loading order data" /> : null}
        {isError ? (
          <Alert>
            {getApiError(customerLoadError ?? productLoadError).message}
          </Alert>
        ) : null}
        {!isLoading && !isError && (!customers.length || !products.length) ? (
          <EmptyState
            title="Order setup incomplete"
            description="Add at least one customer and one product before creating an order."
          />
        ) : null}
        {!isLoading && !isError && customers.length && products.length ? (
          <OrderForm
            customers={customers}
            products={products}
            isSubmitting={createState.isLoading}
            onSubmit={handleCreate}
          />
        ) : null}
      </section>
    </main>
  );
}
