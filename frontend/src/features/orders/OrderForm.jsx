import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";

import { applyFieldError, getApiError } from "@/api/apiError";
import { Button } from "@/components/common/Button";
import { IconButton } from "@/components/common/IconButton";
import { Alert } from "@/components/feedback/Alert";
import { NumberField } from "@/components/forms/NumberField";
import { SelectField } from "@/components/forms/SelectField";
import { orderSchema } from "@/features/orders/orderValidation";
import { formatCurrency, toNumber } from "@/utils/formatters";
import styles from "@/features/orders/OrderForm.module.scss";

const defaultValues = {
  customer_id: "",
  items: [{ product_id: "", quantity: 1 }],
};

function isInsufficientStockError(error) {
  const apiError = getApiError(error);
  return apiError.message.toLowerCase().includes("insufficient stock");
}

export function OrderForm({ customers, products, isSubmitting, onSubmit }) {
  const [formError, setFormError] = useState("");
  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const {
    control,
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(orderSchema),
    defaultValues,
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchedItems = watch("items");
  const estimatedTotal = watchedItems.reduce((total, item) => {
    const product = productsById.get(item.product_id);
    return total + toNumber(product?.price) * toNumber(item.quantity);
  }, 0);
  const hasStockWarning = watchedItems.some((item) => {
    const product = productsById.get(item.product_id);
    return product && toNumber(item.quantity) > product.quantity_in_stock;
  });

  async function submit(values) {
    setFormError("");

    try {
      await onSubmit(values);
    } catch (error) {
      if (isInsufficientStockError(error)) {
        return;
      }

      const message = applyFieldError(error, setError);

      if (message) {
        setFormError(message);
      }
    }
  }

  return (
    <form className={styles.root} onSubmit={handleSubmit(submit)} noValidate>
      <Alert>{formError}</Alert>

      <SelectField
        label="Customer"
        registration={register("customer_id")}
        error={errors.customer_id}
      >
        <option value="">Select customer</option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.full_name} ({customer.email})
          </option>
        ))}
      </SelectField>

      <section className={styles.items}>
        <div className={styles.itemsHeader}>
          <h2>Products</h2>
          <Button
            variant="secondary"
            size="sm"
            icon={Plus}
            onClick={() => append({ product_id: "", quantity: 1 })}
          >
            Add item
          </Button>
        </div>

        {errors.items?.message || errors.items?.root?.message ? (
          <Alert>{errors.items.message ?? errors.items.root.message}</Alert>
        ) : null}

        <div className={styles.itemRows}>
          {fields.map((field, index) => {
            const selectedProduct = productsById.get(watchedItems[index]?.product_id);
            const requestedQuantity = toNumber(watchedItems[index]?.quantity);
            const hasStockWarning =
              selectedProduct &&
              requestedQuantity > selectedProduct.quantity_in_stock;

            return (
              <div key={field.id} className={styles.itemRow}>
                <SelectField
                  label="Product"
                  registration={register(`items.${index}.product_id`)}
                  error={errors.items?.[index]?.product_id}
                >
                  <option value="">Select product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku}) - {product.quantity_in_stock} left
                    </option>
                  ))}
                </SelectField>

                <NumberField
                  label="Quantity"
                  min="1"
                  step="1"
                  registration={register(`items.${index}.quantity`)}
                  error={errors.items?.[index]?.quantity}
                />

                <div className={styles.itemMeta}>
                  <span className={styles.metaLabel}>Amount</span>
                  <strong className={styles.amountValue}>
                    {selectedProduct
                      ? formatCurrency(
                          toNumber(selectedProduct.price) * requestedQuantity
                        )
                      : formatCurrency(0)}
                  </strong>
                  {hasStockWarning ? (
                    <span className={styles.stockWarning}>
                      Only {selectedProduct.quantity_in_stock} available
                    </span>
                  ) : null}
                </div>

                <IconButton
                  className={styles.removeItemButton}
                  label="Remove item"
                  icon={Trash2}
                  variant="danger"
                  onClick={() => remove(index)}
                />
              </div>
            );
          })}
        </div>
      </section>

      <div className={styles.footer}>
        <div className={styles.summary}>
          <span>Estimated total</span>
          <strong>{formatCurrency(estimatedTotal)}</strong>
        </div>
        <Button type="submit" isLoading={isSubmitting} disabled={hasStockWarning}>
          Create order
        </Button>
      </div>
    </form>
  );
}
