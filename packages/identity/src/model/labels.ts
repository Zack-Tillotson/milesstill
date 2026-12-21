// Words the identity views show for stored values. One place, so the wording is the same everywhere.
import type { Role } from "../roles";
import type { ApplicationStatus, UserStatus } from "./records";

export const ROLE_LABELS: Record<Role, string> = {
  coach: "Coach",
  athlete: "Athlete",
  admin: "Admin",
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: "Active",
  suspended: "Suspended",
  pending: "Pending",
};

/** A new account (no status stored yet) reads as "New account", not as pending. */
export function userStatusLabel(status: UserStatus | null): string {
  return status === null ? "New account" : USER_STATUS_LABELS[status];
}

/** The colour of a status badge. The label carries the meaning too, so colour is never the only cue (NFR-002). */
export function userStatusTone(status: UserStatus | null): "success" | "error" | "warning" | "neutral" {
  if (status === "active") return "success";
  if (status === "suspended") return "error";
  if (status === "pending") return "warning";
  return "neutral";
}

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export function applicationStatusLabel(status: ApplicationStatus): string {
  return APPLICATION_STATUS_LABELS[status];
}

export function applicationStatusTone(status: ApplicationStatus): "success" | "error" | "warning" {
  if (status === "approved") return "success";
  if (status === "rejected") return "error";
  return "warning";
}
