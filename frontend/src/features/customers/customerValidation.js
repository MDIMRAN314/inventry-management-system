import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

export const customerSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required.").max(150),
  email: z.string().trim().email("Enter a valid email address.").max(255),
  phone: z
    .string()
    .min(1, "Phone number is required.")
    .refine((value) => isValidPhoneNumber(value), "Enter a valid phone number."),
  company_name: z.string().trim().max(150).optional().or(z.literal("")),
  address_line: z.string().trim().max(255).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  country: z.string().trim().max(100).optional().or(z.literal("")),
});
