import { z } from "zod";

export const orderSchema = z
  .object({
    customer_id: z.string().uuid("Select a customer."),
    items: z
      .array(
        z.object({
          product_id: z.string().uuid("Select a product."),
          quantity: z.coerce
            .number()
            .int("Quantity must be a whole number.")
            .positive("Quantity must be greater than zero."),
        })
      )
      .min(1, "Add at least one product."),
  })
  .superRefine((value, ctx) => {
    const seen = new Map();

    value.items.forEach((item, index) => {
      if (!item.product_id) {
        return;
      }

      if (seen.has(item.product_id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Product is already selected.",
          path: ["items", index, "product_id"],
        });
      }

      seen.set(item.product_id, true);
    });
  });

