import { z } from "zod";

const passwordPolicy = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .refine(
    (value) =>
      /[a-z]/.test(value) &&
      /[A-Z]/.test(value) &&
      /\d/.test(value) &&
      /[^A-Za-z0-9]/.test(value),
    "Use uppercase, lowercase, number, and special character."
  );

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const signupSchema = z
  .object({
    full_name: z.string().trim().min(2, "Full name is required."),
    email: z.string().email("Enter a valid email address."),
    password: passwordPolicy,
    confirm_password: z.string().min(8, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match.",
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    otp: z.string().regex(/^\d{6}$/, "Enter the 6 digit OTP."),
    new_password: passwordPolicy,
    confirm_password: z.string().min(8, "Confirm your password."),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match.",
  });
