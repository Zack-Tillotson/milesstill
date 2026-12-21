"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@mantine/core";

type Props = {
  /** The label before the first press. */
  label: ReactNode;
  /** The label after the first press. Pressing it again runs onConfirm. */
  confirmLabel?: string;
  onConfirm: () => void;
  /** A Mantine colour name or a status colour. Defaults to error, for destructive actions. */
  color?: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: "filled" | "light" | "outline" | "subtle";
};

// A two-step button for actions that cannot be undone. Escape or leaving the button cancels the first press.
export function ConfirmButton({
  label,
  confirmLabel = "Confirm",
  onConfirm,
  color = "error",
  loading,
  disabled,
  variant = "filled",
}: Props) {
  const [armed, setArmed] = useState(false);

  function press() {
    if (!armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    onConfirm();
  }

  return (
    <Button
      color={color}
      variant={variant}
      loading={loading}
      disabled={disabled}
      onClick={press}
      onBlur={() => setArmed(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && armed) {
          // Stop the Escape here, so a surrounding dialog does not also close.
          event.stopPropagation();
          setArmed(false);
        }
      }}
    >
      {armed ? confirmLabel : label}
    </Button>
  );
}
