import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import styles from "@/components/common/IconButton.module.scss";

export function IconButton({
  label,
  tooltip = label,
  icon: Icon,
  variant = "ghost",
  className = "",
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}) {
  const buttonRef = useRef(null);
  const tooltipId = useId();
  const [tooltipPosition, setTooltipPosition] = useState(null);

  function showTooltip() {
    if (!buttonRef.current || !tooltip) {
      return;
    }

    const rect = buttonRef.current.getBoundingClientRect();
    const placement = rect.top < 48 ? "bottom" : "top";
    const left = Math.min(
      Math.max(rect.left + rect.width / 2, 16),
      window.innerWidth - 16
    );
    const top = placement === "top" ? rect.top - 8 : rect.bottom + 8;

    setTooltipPosition({ left, top, placement });
  }

  function hideTooltip() {
    setTooltipPosition(null);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={tooltipPosition ? tooltipId : undefined}
        className={`${styles.root} ${styles[variant]} ${className}`}
        onMouseEnter={(event) => {
          showTooltip();
          onMouseEnter?.(event);
        }}
        onMouseLeave={(event) => {
          hideTooltip();
          onMouseLeave?.(event);
        }}
        onFocus={(event) => {
          showTooltip();
          onFocus?.(event);
        }}
        onBlur={(event) => {
          hideTooltip();
          onBlur?.(event);
        }}
        {...props}
      >
        <Icon size={17} aria-hidden="true" />
      </button>
      {tooltipPosition && typeof document !== "undefined"
        ? createPortal(
            <span
              id={tooltipId}
              className={styles.tooltip}
              role="tooltip"
              data-placement={tooltipPosition.placement}
              style={{
                left: tooltipPosition.left,
                top: tooltipPosition.top,
              }}
            >
              {tooltip}
            </span>,
            document.body
          )
        : null}
    </>
  );
}
