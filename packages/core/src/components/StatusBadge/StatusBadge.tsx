"use client";

import type { ReactNode } from "react";
import { Badge } from "@mantine/core";
import { icons } from "../../icons";

type Status = "success" | "warning" | "error" | "info" | "neutral";

// The four status colours (D-025), each with its icon. Neutral is grey and uses a plain mark.
const statusMeta: Record<Status, { colour: string; icon: typeof icons.success }> = {
  success: { colour: "success", icon: icons.success },
  warning: { colour: "warning", icon: icons.warning },
  error: { colour: "error", icon: icons.error },
  info: { colour: "info", icon: icons.info },
  neutral: { colour: "gray", icon: icons.more },
};

type Props = {
  status: Status;
  children: ReactNode;
};

export function StatusBadge({ status, children }: Props) {
  const { colour, icon: Icon } = statusMeta[status];
  return (
    <Badge color={colour} variant="light" leftSection={<Icon aria-hidden="true" size={14} weight="duotone" color="currentColor" />}>
      {children}
    </Badge>
  );
}
