"use client";

import { StatusBadge } from "@milesstill/core";
import { SEVERITY_LABELS, type Severity } from "../../model/records";

// Status is never color alone (D-025): each step has its color, its icon and its words. Noticed is information, managing is
// a warning, and needs attention is an error, so it stands out on a list of injuries without anyone reading closely.
const STATUS = { noticed: "info", managing: "warning", "needs-attention": "error" } as const;

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <StatusBadge status={STATUS[severity]}>{SEVERITY_LABELS[severity]}</StatusBadge>;
}
