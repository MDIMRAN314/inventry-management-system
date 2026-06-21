import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import styles from "@/features/auth/PasswordField.module.scss";

export function PasswordField({
  label,
  error,
  registration,
  placeholder = "Enter password",
}) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <label className={styles.root}>
      <span>{label}</span>
      <div className={styles.controlWrap}>
        <input
          type={isVisible ? "text" : "password"}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          {...registration}
        />
        <button
          type="button"
          aria-label={isVisible ? "Hide password" : "Show password"}
          onClick={() => setIsVisible((current) => !current)}
        >
          <Icon size={16} aria-hidden="true" />
        </button>
      </div>
      <span className={`${styles.error} ${!error ? styles.errorEmpty : ""}`}>
        {error?.message ?? "\u00a0"}
      </span>
    </label>
  );
}
