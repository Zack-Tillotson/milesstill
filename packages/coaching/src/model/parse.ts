// Turns what the database returns into typed records. Unknown or malformed data yields null (or a
// safe default), so a bad record never reaches a view as if it were valid.
import { isDateKey } from "@milesstill/shared";
import { INVITATION_STATUSES, isInjurySeverity, type ClientSummary, type CoachProfile, type Invitation, type Offering } from "./records";

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/** RTDB returns a list as an array, or as an object keyed by index when it is sparse. Both are accepted. */
export function listValues(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.filter((v) => v !== null && v !== undefined);
  if (isObject(value)) return Object.values(value).filter((v) => v !== null && v !== undefined);
  return [];
}

export function parseInvitation(id: string, value: unknown): Invitation | null {
  if (!isObject(value)) return null;
  const status = value.status;
  if (typeof status !== "string" || !(INVITATION_STATUSES as readonly string[]).includes(status)) return null;
  if (typeof value.coachId !== "string" || typeof value.createdAt !== "number" || typeof value.expiresAt !== "number") return null;
  return {
    id,
    coachId: value.coachId,
    coachDisplayName: str(value.coachDisplayName),
    status: status as Invitation["status"],
    createdAt: value.createdAt,
    expiresAt: value.expiresAt,
    ...(typeof value.athleteLabel === "string" ? { athleteLabel: value.athleteLabel } : {}),
    ...(typeof value.acceptedBy === "string" ? { acceptedBy: value.acceptedBy } : {}),
    ...(typeof value.acceptedAt === "number" ? { acceptedAt: value.acceptedAt } : {}),
  };
}

/** A coach's dashboard: an object keyed by athlete id. Malformed entries are skipped. */
export function parseClientSummaries(value: unknown): ClientSummary[] {
  if (!isObject(value)) return [];
  const out: ClientSummary[] = [];
  for (const [athleteId, entry] of Object.entries(value)) {
    if (!isObject(entry)) continue;
    const last = entry.lastLogDate;
    const lastLogDate = typeof last === "string" && isDateKey(last) ? last : undefined;
    out.push({
      athleteId,
      displayName: str(entry.displayName, "Athlete"),
      ...(lastLogDate ? { lastLogDate } : {}),
      missedRuns7d: num(entry.missedRuns7d),
      plannedRuns7d: num(entry.plannedRuns7d),
      completedRuns7d: num(entry.completedRuns7d),
      unreadMessages: num(entry.unreadMessages),
      unreadComments: num(entry.unreadComments),
      ...(num(entry.strengthSessions7d) > 0 ? { strengthSessions7d: num(entry.strengthSessions7d) } : {}),
      ...(num(entry.strengthPlanned7d) > 0 ? { strengthPlanned7d: num(entry.strengthPlanned7d) } : {}),
      ...(num(entry.openInjuries) > 0 ? { openInjuries: num(entry.openInjuries) } : {}),
      ...(isInjurySeverity(entry.worstInjury) ? { worstInjury: entry.worstInjury } : {}),
      updatedAt: num(entry.updatedAt),
    });
  }
  return out;
}

function parseOffering(value: unknown): Offering | null {
  if (!isObject(value) || typeof value.id !== "string") return null;
  return {
    id: value.id,
    name: str(value.name),
    description: str(value.description),
    priceText: str(value.priceText),
  };
}

export function parseCoachProfile(coachId: string, value: unknown): CoachProfile | null {
  if (!isObject(value)) return null;
  return {
    coachId,
    displayName: str(value.displayName),
    bio: str(value.bio),
    ...(typeof value.photoURL === "string" && value.photoURL !== "" ? { photoURL: value.photoURL } : {}),
    qualifications: listValues(value.qualifications).filter((q): q is string => typeof q === "string"),
    offerings: listValues(value.offerings).map(parseOffering).filter((o): o is Offering => o !== null),
    updatedAt: num(value.updatedAt),
  };
}
