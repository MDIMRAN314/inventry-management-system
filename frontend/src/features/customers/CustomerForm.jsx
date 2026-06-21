import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { getApiError } from "@/api/apiError";
import { Alert } from "@/components/feedback/Alert";
import { FormActions } from "@/components/forms/FormActions";
import { TextField } from "@/components/forms/TextField";
import { customerSchema } from "@/features/customers/customerValidation";
import styles from "@/features/customers/CustomerForm.module.scss";

const emptyValues = {
  full_name: "",
  email: "",
  phone: "",
  company_name: "",
  address_line: "",
  city: "",
  country: "",
};

export function CustomerForm({
  submitLabel = "Add customer",
  isSubmitting,
  onSubmit,
  onCancel,
}) {
  const [formError, setFormError] = useState("");
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: emptyValues,
  });

  async function submit(values) {
    setFormError("");

    try {
      await onSubmit(values);
      reset(emptyValues);
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.field === "email") {
        setError("email", { type: "server", message: apiError.message });
        return;
      }

      if (apiError.field === "phone") {
        setError("phone", { type: "server", message: apiError.message });
        return;
      }

      setFormError(apiError.message);
    }
  }

  return (
    <form className={styles.root} onSubmit={handleSubmit(submit)} noValidate>
      <div className={styles.body}>
        <Alert>{formError}</Alert>
        <div className={styles.grid}>
          <TextField
            className={styles.fieldQuarter}
            label="Full name"
            placeholder="Ayesha Khan"
            registration={register("full_name")}
            error={errors.full_name}
          />
          <TextField
            className={styles.fieldQuarter}
            label="Email"
            type="email"
            placeholder="ayesha@example.com"
            registration={register("email")}
            error={errors.email}
          />
          <TextField
            className={styles.fieldQuarter}
            label="Company"
            placeholder="Bright Retail Co."
            registration={register("company_name")}
            error={errors.company_name}
          />
          <label className={styles.phoneField}>
            <span>Phone</span>
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  international
                  defaultCountry="IN"
                  countryCallingCodeEditable={false}
                  placeholder="Enter phone number"
                  value={field.value}
                  onChange={(value) => field.onChange(value ?? "")}
                  className={styles.phoneInput}
                />
              )}
            />
            <span className={`${styles.error} ${!errors.phone ? styles.errorEmpty : ""}`}>
              {errors.phone?.message ?? "\u00a0"}
            </span>
          </label>
          <TextField
            className={styles.addressField}
            label="Address"
            placeholder="12 Market Road"
            registration={register("address_line")}
            error={errors.address_line}
          />
          <TextField
            className={styles.fieldQuarter}
            label="City"
            placeholder="Bengaluru"
            registration={register("city")}
            error={errors.city}
          />
          <TextField
            className={styles.fieldQuarter}
            label="Country"
            placeholder="India"
            registration={register("country")}
            error={errors.country}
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
