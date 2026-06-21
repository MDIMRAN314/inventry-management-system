import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useEffect } from "react";

import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { dismissToast } from "@/store/uiSlice";
import styles from "@/components/feedback/ToastHost.module.scss";

const toastIcons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

export function ToastHost() {
  const dispatch = useAppDispatch();
  const toasts = useAppSelector((state) => state.ui.toasts);

  useEffect(() => {
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dispatch(dismissToast(toast.id));
      }, toast.duration ?? 3500)
    );

    return () => {
      timers.forEach(window.clearTimeout);
    };
  }, [dispatch, toasts]);

  return (
    <div className={styles.root} aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => {
        const Icon = toastIcons[toast.type] ?? Info;

        return (
          <div key={toast.id} className={`${styles.toast} ${styles[toast.type]}`}>
            <Icon className={styles.icon} size={18} aria-hidden="true" />
            <span className={styles.message}>{toast.message}</span>
            <button
              type="button"
              className={styles.close}
              aria-label="Dismiss notification"
              onClick={() => dispatch(dismissToast(toast.id))}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
