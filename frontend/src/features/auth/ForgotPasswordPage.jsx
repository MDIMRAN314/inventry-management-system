import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";

import { getApiError } from "@/api/apiError";
import {
  useConfirmPasswordResetMutation,
  useRequestPasswordResetMutation,
} from "@/api/inventoryApi";
import { Button } from "@/components/common/Button";
import { TextField } from "@/components/forms/TextField";
import { AuthShell } from "@/features/auth/AuthShell";
import { PasswordField } from "@/features/auth/PasswordField";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/features/auth/authValidation";
import styles from "@/features/auth/AuthForm.module.scss";

export function ForgotPasswordPage() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [requestPasswordReset, requestState] = useRequestPasswordResetMutation();
  const [confirmPasswordReset, confirmState] = useConfirmPasswordResetMutation();

  const emailForm = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const resetForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { otp: "", new_password: "", confirm_password: "" },
  });

  async function submitEmail(values) {
    try {
      const response = await requestPasswordReset(values).unwrap();
      setEmail(values.email);
      setDevOtp(response.dev_otp ?? "");
      setStep("otp");
    } catch (error) {
      const apiError = getApiError(error);
      emailForm.setError("email", {
        type: "server",
        message: apiError.message,
      });
    }
  }

  async function submitReset(values) {
    try {
      await confirmPasswordReset({
        email,
        otp: values.otp,
        new_password: values.new_password,
      }).unwrap();
      setStep("success");
    } catch (error) {
      const apiError = getApiError(error);
      const field = ["otp", "new_password"].includes(apiError.field)
        ? apiError.field
        : "otp";

      resetForm.setError(field, { type: "server", message: apiError.message });
    }
  }

  return (
    <AuthShell>
      <div className={styles.root}>
        {step !== "success" ? (
          <Link className={styles.backButton} to="/login">
            <ArrowLeft size={14} aria-hidden="true" />
            Back
          </Link>
        ) : null}

        {step === "email" ? (
          <>
            <div className={styles.header}>
              <h1>Forgot password</h1>
              <p>Enter your registered email address.</p>
            </div>
            <form
              className={styles.form}
              onSubmit={emailForm.handleSubmit(submitEmail)}
              noValidate
            >
              <TextField
                label="Email address"
                type="email"
                placeholder="owner@example.com"
                registration={emailForm.register("email")}
                error={emailForm.formState.errors.email}
              />
              <Button type="submit" isLoading={requestState.isLoading}>
                Send OTP
              </Button>
            </form>
          </>
        ) : null}

        {step === "otp" ? (
          <>
            <div className={styles.header}>
              <h1>Enter OTP</h1>
              <p>Use the code sent to {email} and set a new password.</p>
            </div>
            <form
              className={styles.form}
              onSubmit={resetForm.handleSubmit(submitReset)}
              noValidate
            >
              {devOtp ? (
                <div className={styles.devOtp}>Development OTP: {devOtp}</div>
              ) : null}
              <TextField
                label="OTP"
                inputMode="numeric"
                maxLength="6"
                placeholder="6 digit code"
                registration={resetForm.register("otp")}
                error={resetForm.formState.errors.otp}
              />
              <PasswordField
                label="New password"
                registration={resetForm.register("new_password")}
                error={resetForm.formState.errors.new_password}
              />
              <PasswordField
                label="Confirm password"
                registration={resetForm.register("confirm_password")}
                error={resetForm.formState.errors.confirm_password}
              />
              <Button type="submit" isLoading={confirmState.isLoading}>
                Update password
              </Button>
            </form>
          </>
        ) : null}

        {step === "success" ? (
          <div className={styles.success}>
            <span className={styles.successIcon}>
              <CheckCircle2 size={30} aria-hidden="true" />
            </span>
            <div className={styles.header}>
              <h1>Password updated</h1>
              <p>You can sign in with your new password.</p>
            </div>
            <Link className={styles.primaryLink} to="/login">
              Back to sign in
            </Link>
          </div>
        ) : null}
      </div>
    </AuthShell>
  );
}
