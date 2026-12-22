"use client";

import type { ReactNode } from "react";
import { Badge } from "@mantine/core";
import { icons } from "../../icons";

type Status = "success" | "warning" | "error" | "info" | "neutral";

// The four status colors (D-025), each with its icon. Neutral is gray and uses a plain mark.
const statusMeta: Record<Status, { color: string; icon: typeof icons.success }> = {
  success: { color: "success", icon: icons.success },
  warning: { color: "warning", icon: icons.warning },
  error: { color: "error", icon: icons.error },
  info: { color: "info", icon: icons.info },
  neutral: { color: "gray", icon: icons.more },
};

type Props = {
  status: Status;
  children: ReactNode;
};

export function StatusBadge({ status, children }: Props) {
  const { color, icon: Icon } = statusMeta[status];
  return (
    <Badge color={color} variant="light" leftSection={<Icon aria-hidden="true" size={14} weight="duotone" color="currentColor" />}>
      {children}
    </Badge>
  );
}
