// The rules for injuries: building the records, their history, and what the athlete types. Pure: no React, no I/O.
// The memory port and the database adapter both build records here, so they cannot disagree.
import { ATTACHMENT_LIMITS, type Attachment } from "@milesstill/media/model";
import { dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import {
  INJURY_LIMITS,
  SEVERITIES,
  type Injury,
  type InjuryUpdate,
  type Severity,
  type Trend,
  type UpdateKind,
} from "./records";

/** Worse is higher. */
export function severityRank(severity: Severity): number {
  return SEVERITIES.indexOf(severity);
}

/** How the next severity moved against the one before. */
export function trendBetween(previous: Severity, next: Severity): Trend {
  const change = severityRank(next) - severityRank(previous);
  return change < 0 ? "better" : change > 0 ? "worse" : "same";
}

export const TREND_LABELS: Record<Trend, string> = {
  better: "Getting better",
  same: "About the same",
  worse: "Getting worse",
};

/** The input to report a new injury, as the athlete gave it. */
export type ReportInput = {
  title: string;
  severity: Severity;
  startedOn: DateKey;
  note?: string;
  attachments?: readonly Attachment[];
};

/** The input to add an update to an open injury. */
export type UpdateInput = { severity: Severity; note?: string; attachments?: readonly Attachment[] };

/** The input to mark an injury healed. A last note and photos are welcome, and optional. */
export type HealInput = { note?: string; attachments?: readonly Attachment[] };

function updateRecord(input: { id: string; injuryId: string; kind: UpdateKind; severity: Severity; note?: string; attachments?: readonly Attachment[]; now: number }): InjuryUpdate {
  const note = input.note?.trim();
  const update: InjuryUpdate = {
    id: input.id,
    injuryId: input.injuryId,
    kind: input.kind,
    severity: input.severity,
    attachments: [...(input.attachments ?? [])],
    createdAt: input.now,
  };
  if (note) update.note = note;
  return update;
}

/** A new injury and its first update (kind "reported"). */
export function reportInjury(
  input: ReportInput,
  ids: { injuryId: string; updateId: string },
  athleteId: string,
  now: number,
): { injury: Injury; update: InjuryUpdate } {
  const injury: Injury = {
    id: ids.injuryId,
    athleteId,
    title: input.title.trim(),
    severity: input.severity,
    status: "open",
    startedOn: input.startedOn,
    createdAt: now,
    updatedAt: now,
  };
  const update = updateRecord({ id: ids.updateId, injuryId: ids.injuryId, kind: "reported", severity: input.severity, note: input.note, attachments: input.attachments, now });
  return { injury, update };
}

/** The update to add to an open injury, and the injury as it stands afterwards. A healed injury takes no update. */
export function updateInjury(injury: Injury, input: UpdateInput, updateId: string, now: number): { injury: Injury; update: InjuryUpdate } {
  if (injury.status !== "open") throw new Error("A healed injury cannot be updated.");
  const update = updateRecord({ id: updateId, injuryId: injury.id, kind: "update", severity: input.severity, note: input.note, attachments: input.attachments, now });
  return { injury: { ...injury, severity: input.severity, trend: trendBetween(injury.severity, input.severity), updatedAt: now }, update };
}

/** The last entry in an injury's history, and the injury marked healed. Its severity stays where it was. */
export function healInjury(injury: Injury, input: HealInput, updateId: string, now: number): { injury: Injury; update: InjuryUpdate } {
  if (injury.status !== "open") throw new Error("This injury is already healed.");
  const update = updateRecord({ id: updateId, injuryId: injury.id, kind: "healed", severity: injury.severity, note: input.note, attachments: input.attachments, now });
  return { injury: { ...injury, status: "healed", healedAt: now, updatedAt: now }, update };
}

/** The injuries still open: the worst first, then the most recently updated. */
export function openInjuries(injuries: readonly Injury[]): Injury[] {
  return injuries
    .filter((injury) => injury.status === "open")
    .sort((a, b) => severityRank(b.severity) - severityRank(a.severity) || b.updatedAt - a.updatedAt);
}

/** The injuries that have healed, the most recent first. */
export function healedInjuries(injuries: readonly Injury[]): Injury[] {
  return injuries.filter((injury) => injury.status === "healed").sort((a, b) => (b.healedAt ?? b.updatedAt) - (a.healedAt ?? a.updatedAt));
}

/** The worst severity among the open injuries, or null when none are open. */
export function worstOpenSeverity(injuries: readonly Pick<Injury, "status" | "severity">[]): Severity | null {
  let worst: Severity | null = null;
  for (const injury of injuries) {
    if (injury.status !== "open") continue;
    if (worst === null || severityRank(injury.severity) > severityRank(worst)) worst = injury.severity;
  }
  return worst;
}

/** An injury's history, newest first. */
export function historyOf(updates: readonly InjuryUpdate[]): InjuryUpdate[] {
  return [...updates].sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));
}

/** How each update moved against the one before it, by update id. The first update has none. */
export function trendsByUpdate(updates: readonly InjuryUpdate[]): Map<string, Trend> {
  const trends = new Map<string, Trend>();
  const ordered = [...updates].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  ordered.forEach((update, index) => {
    if (index === 0 || update.kind === "healed") return;
    trends.set(update.id, trendBetween(ordered[index - 1].severity, update.severity));
  });
  return trends;
}

/** The day a timestamp falls on, in the reader's time zone. */
export function dayOf(timestamp: number): DateKey {
  return dateKeyOf(new Date(timestamp));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Tue 22 Dec". */
export function shortDate(key: DateKey): string {
  const [year, month, day] = key.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday} ${day} ${MONTHS[month - 1]}`;
}

// ---- What the athlete types ----------------------------------------------------------------------------------------

export type ReportForm = { title: string; severity: Severity | null; startedOn: string; note: string; attachments: Attachment[] };
export type UpdateForm = { severity: Severity | null; note: string; attachments: Attachment[] };
export type InjuryErrors = { title?: string; severity?: string; startedOn?: string; note?: string; attachments?: string };

function noteErrors(note: string, attachments: readonly Attachment[], errors: InjuryErrors): void {
  if (note.trim().length > INJURY_LIMITS.maxNoteLength) {
    errors.note = `Keep the note under ${INJURY_LIMITS.maxNoteLength.toLocaleString("en-GB")} characters.`;
  }
  if (attachments.length > ATTACHMENT_LIMITS.maxPerItem) errors.attachments = `Add up to ${ATTACHMENT_LIMITS.maxPerItem} photos.`;
}

export function validateReport(form: ReportForm, today: DateKey): InjuryErrors {
  const errors: InjuryErrors = {};
  const title = form.title.trim();
  if (title.length === 0) errors.title = "Say what it is, for example “Left calf”.";
  else if (title.length > INJURY_LIMITS.maxTitleLength) errors.title = `Keep it under ${INJURY_LIMITS.maxTitleLength} characters.`;
  if (form.severity === null) errors.severity = "Choose how it is now.";
  if (!isDateKey(form.startedOn)) errors.startedOn = "Choose the day it started.";
  else if (form.startedOn > today) errors.startedOn = "The day it started cannot be in the future.";
  noteErrors(form.note, form.attachments, errors);
  return errors;
}

export function validateUpdate(form: UpdateForm): InjuryErrors {
  const errors: InjuryErrors = {};
  if (form.severity === null) errors.severity = "Choose how it is now.";
  noteErrors(form.note, form.attachments, errors);
  return errors;
}

export const hasErrors = (errors: InjuryErrors): boolean => Object.keys(errors).length > 0;
