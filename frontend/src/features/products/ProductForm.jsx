import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldError } from "@/api/apiError";
import { Alert } from "@/components/feedback/Alert";
import { FormActions } from "@/components/forms/FormActions";
import { NumberField } from "@/components/forms/NumberField";
import { TextField } from "@/components/forms/TextField";
import { productSchema } from "@/features/products/productValidation";
import styles from "@/features/products/ProductForm.module.scss";

const emptyValues = {
  name: "",
  sku: "",
  category: "",
  description: "",
  price: "",
  quantity_in_stock: "",
  reorder_level: "5",
};

export function ProductForm({
  initialValues,
  submitLabel = "Save product",
  isSubmitting = false,
  onSubmit,
  onCancel,
}) {
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: initialValues ?? emptyValues,
  });

  useEffect(() => {
    reset(initialValues ?? emptyValues);
    setFormError("");
  }, [initialValues, reset]);

  async function submit(values) {
    setFormError("");

    try {
      await onSubmit(values);

      if (!initialValues) {
        reset(emptyValues);
      }
    } catch (error) {
      const message = applyFieldError(error, setError);

      if (message) {
        setFormError(message);
      }
    }
  }

  return (
    <form className={styles.root} onSubmit={handleSubmit(submit)} noValidate>
      <div className={styles.body}>
        <Alert>{formError}</Alert>
        <div className={styles.grid}>
          <TextField
            label="Product name"
            placeholder="Mechanical keyboard"
            registration={register("name")}
            error={errors.name}
          />
          <TextField
            label="SKU"
            placeholder="KEY-001"
            registration={register("sku")}
            error={errors.sku}
          />
          <TextField
            label="Category"
            placeholder="Accessories"
            registration={register("category")}
            error={errors.category}
          />
          <NumberField
            label="Price"
            min="0"
            step="0.01"
            placeholder="49.99"
            registration={register("price")}
            error={errors.price}
          />
          <NumberField
            label="Quantity"
            min="0"
            step="1"
            placeholder="20"
            registration={register("quantity_in_stock")}
            error={errors.quantity_in_stock}
          />
          <NumberField
            label="Reorder level"
            min="0"
            step="1"
            placeholder="5"
            registration={register("reorder_level")}
            error={errors.reorder_level}
          />
          <TextField
            className={styles.descriptionField}
            label="Description"
            placeholder="Short internal product note"
            registration={register("description")}
            error={errors.description}
          />
        </div>
      </div>
      <div className={styles.footer}>
        <FormActions
          submitLabel={submitLabel}
          isSubmitting={isSubmitting}
          onCancel={onCancel}
        />
      </div>
    </form>
  );
}
