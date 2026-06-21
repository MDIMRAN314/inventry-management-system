import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";

import { getApiError } from "@/api/apiError";
import { useSignupMutation } from "@/api/inventoryApi";
import { Button } from "@/components/common/Button";
import { TextField } from "@/components/forms/TextField";
import { useAppDispatch } from "@/app/hooks";
import { AuthShell } from "@/features/auth/AuthShell";
import { PasswordField } from "@/features/auth/PasswordField";
import { signupSchema } from "@/features/auth/authValidation";
import { setCredentials } from "@/store/authSlice";
import styles from "@/features/auth/AuthForm.module.scss";

export function SignUpPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [signup, signupState] = useSignupMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  async function submit(values) {
    try {
      const response = await signup({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
      }).unwrap();
      dispatch(setCredentials(response));
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const apiError = getApiError(error);
      const field = ["full_name", "email", "password"].includes(apiError.field)
        ? apiError.field
        : "email";

      setError(field, { type: "server", message: apiError.message });
    }
  }

  return (
    <AuthShell>
      <div className={styles.root}>
        <div className={styles.header}>
          <h1>Create account</h1>
          <p>Set up access for inventory operations.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
          <TextField
            label="Full name"
            placeholder="Md Imran"
            registration={register("full_name")}
            error={errors.full_name}
          />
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
          <PasswordField
            label="Confirm password"
            registration={register("confirm_password")}
            error={errors.confirm_password}
          />
          <Button type="submit" isLoading={signupState.isLoading}>
            Create account
          </Button>
        </form>

        <p className={styles.footerText}>
          Already have an account?{" "}
          <Link className={styles.textLink} to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
