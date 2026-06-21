import { Button } from "@/components/common/Button";
import styles from "@/components/forms/FormActions.module.scss";

export function FormActions({
  submitLabel,
  cancelLabel = "Cancel",
  isSubmitting,
  onCancel,
}) {
  return (
    <div className={styles.root}>
      {onCancel ? (
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {cancelLabel}
        </Button>
      ) : null}
      <Button type="submit" isLoading={isSubmitting}>
        {submitLabel}
      </Button>
    </div>
  );
}

