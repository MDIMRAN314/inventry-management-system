import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { getApiError } from "@/api/apiError";
import { useLoginMutation } from "@/api/inventoryApi";
import { Button } from "@/components/common/Button";
import { TextField } from "@/components/forms/TextField";
import { useAppDispatch } from "@/app/hooks";
import { AuthShell } from "@/features/auth/AuthShell";
import { PasswordField } from "@/features/auth/PasswordField";
import { loginSchema } from "@/features/auth/authValidation";
import { setCredentials } from "@/store/authSlice";
import styles from "@/features/auth/AuthForm.module.scss";

export function SignInPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [login, loginState] = useLoginMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const redirectTo = location.state?.from?.pathname ?? "/dashboard";

  async function submit(values) {
    try {
      const response = await login(values).unwrap();
      dispatch(setCredentials(response));
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setError("password", {
        type: "server",
        message: getApiError(error).message,
      });
    }
  }

  return (
    <AuthShell>
      <div className={styles.root}>
        <div className={styles.header}>
          <h1>Welcome back</h1>
          <p>Sign in to manage inventory and orders.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
          <TextField
            label="Email address"
            type="email"
            placeholder="owner@example.com"
            registration={register("email")}
            error={errors.email}
          />
          <PasswordField
            label="Password"
            registration={register("password")}
            error={errors.password}
          />
          <div className={styles.row}>
            <label className={styles.checkbox}>
              <input type="checkbox" defaultChecked />
              <span>Remember me</span>
            </label>
            <Link className={styles.textLink} to="/forgot-password">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" isLoading={loginState.isLoading}>
            Sign in
          </Button>
        </form>

        <p className={styles.footerText}>
          New to Inventory?{" "}
          <Link className={styles.textLink} to="/signup">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
