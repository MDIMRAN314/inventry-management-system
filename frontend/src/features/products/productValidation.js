import { z } from "zod";

export const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required.").max(150),
  sku: z.string().trim().min(1, "SKU is required.").max(80),
  category: z.string().trim().max(80).optional().or(z.literal("")),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  price: z.coerce.number().positive("Price must be greater than zero."),
  quantity_in_stock: z.coerce
    .number()
    .int("Quantity must be a whole number.")
    .min(0, "Quantity cannot be negative."),
  reorder_level: z.coerce
    .number()
    .int("Reorder level must be a whole number.")
    .min(0, "Reorder level cannot be negative."),
});
