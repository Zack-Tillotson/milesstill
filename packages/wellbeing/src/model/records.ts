// Injury records (D-116). Plain JSON-safe types. Timestamps are epoch milliseconds, dates are DateKeys.
import type { DateKey } from "@milesstill/shared";
import type { Attachment } from "@milesstill/media/model";

/**
 * How much an injury matters right now, in the athlete's own words. Three steps, so it is quick to say and easy to compare:
 * noticed (monitoring it), managing (annoying, and being managed), needs attention (severe).
 */
export const SEVERITIES = ["noticed", "managing", "needs-attention"] as const;
export type Severity = (typeof SEVERITIES)[number];

export function isSeverity(value: unknown): value is Severity {
  return typeof value === "string" && (SEVERITIES as readonly string[]).includes(value);
}

export const SEVERITY_LABELS: Record<Severity, string> = {
  noticed: "Noticed",
  managing: "Managing",
  "needs-attention": "Needs attention",
};

/** What each step means, in a line. Shown beside the choice, so nobody has to guess what "managing" is. */
export const SEVERITY_HINTS: Record<Severity, string> = {
  noticed: "Monitoring it. It is there, and it is not in the way.",
  managing: "Annoying. It is in the way a little, and you are managing it.",
  "needs-attention": "Severe. It needs attention.",
};

export const INJURY_STATUSES = ["open", "healed"] as const;
export type InjuryStatus = (typeof INJURY_STATUSES)[number];

export function isInjuryStatus(value: unknown): value is InjuryStatus {
  return typeof value === "string" && (INJURY_STATUSES as readonly string[]).includes(value);
}

/** How an injury moved at its last update: against the update before it. Absent on the first report. */
export const TRENDS = ["better", "same", "worse"] as const;
export type Trend = (typeof TRENDS)[number];

export function isTrend(value: unknown): value is Trend {
  return typeof value === "string" && (TRENDS as readonly string[]).includes(value);
}

/** `injuries/{athleteId}/{injuryId}`. The injury as it stands now. Written by the athlete. */
export type Injury = {
  id: string;
  athleteId: string;
  /** What it is, in the athlete's words: "Left calf". */
  title: string;
  /** How it is now: the severity of the latest update. */
  severity: Severity;
  status: InjuryStatus;
  /** The day it was first noticed. The athlete chooses it, and it may be before they reported it. */
  startedOn: DateKey;
  /** How the latest update moved against the one before. Absent until there is a second update. */
  trend?: Trend;
  createdAt: number;
  /** When the latest update was added. */
  updatedAt: number;
  /** When it was marked healed. Present only when `status` is "healed". */
  healedAt?: number;
};

export const UPDATE_KINDS = ["reported", "update", "healed"] as const;
export type UpdateKind = (typeof UPDATE_KINDS)[number];

export function isUpdateKind(value: unknown): value is UpdateKind {
  return typeof value === "string" && (UPDATE_KINDS as readonly string[]).includes(value);
}

/**
 * `injuryUpdates/{athleteId}/{injuryId}/{updateId}`. One entry in an injury's history: the first report, each later update,
 * and the day it healed. They are never edited or removed, so the history is what happened.
 */
export type InjuryUpdate = {
  id: string;
  injuryId: string;
  kind: UpdateKind;
  severity: Severity;
  note?: string;
  attachments: Attachment[];
  createdAt: number;
};

export const INJURY_LIMITS = { maxTitleLength: 80, maxNoteLength: 2000 } as const;

/** `drinks/{athleteId}/{date}`. The drinks logged for a day, a whole number from 0 to 50. Written by the athlete. */
export type DrinkRecord = { count: number; updatedAt: number };

/** `weights/{athleteId}/{date}`. The weight on a day, in kilograms to one decimal, from 20 to 300. Written by the athlete. */
export type WeightRecord = { kg: number; updatedAt: number };
