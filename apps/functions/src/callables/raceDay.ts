// Race Day callables (contract: packages/race-day/src/contracts.ts). The owner has one race (ADR-027), and its date is the
// end of the plan. The two public callables take no sign-in: the link UUID is the only key a follower has.
import {
  isRaceLinkLive,
  mergeRaceSettings,
  projectPublicRace,
  raceDeactivationAt,
  type CheckIn,
  type Race,
  type RaceComment,
  type RaceLink,
} from "@milesstill/race-day/model";
import type { RaceDayCallables } from "@milesstill/race-day/contracts";
import type { Plan } from "@milesstill/training/model";
import { planPath, raceCommentLimitPath, raceCommentPath, raceCommentsPath, racePath, raceLinkPath } from "@milesstill/firebase/paths";
import { callableDefiner } from "../lib/callable";
import { clean, uidOf } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { failedPrecondition, invalidArgument, notFound, resourceExhausted } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<RaceDayCallables>();

/** Follower comment limits (RISK-008, A16): at most 5 per link in any 10 minutes, and 20 in any 24 hours. */
export const RACE_COMMENT_LIMITS = {
  perTenMinutes: 5,
  tenMinutesMs: 10 * 60 * 1000,
  perDay: 20,
  dayMs: 24 * 60 * 60 * 1000,
} as const;

/** The race as stored. Its check-ins are a child path, so a race read also returns them. */
type StoredRace = Race & { checkIns?: Record<string, CheckIn> };

/**
 * The live race behind a link. An unknown link, a race that is off or past its deactivation, and a link that no longer
 * names this race are all not-found.
 */
async function resolveLiveLink(deps: Pick<Deps, "db" | "now">, linkId: string): Promise<{ athleteId: string; race: StoredRace }> {
  const link = (await deps.db.ref(raceLinkPath(linkId)).get()).val() as RaceLink | null;
  if (!link) throw notFound("This link is not available.");
  const race = (await deps.db.ref(racePath(link.athleteId)).get()).val() as StoredRace | null;
  if (!race || race.linkId !== linkId || !isRaceLinkLive(race, deps.now())) throw notFound("This link is not available.");
  return { athleteId: link.athleteId, race };
}

/** The race's own fields, without its check-ins (a child path). */
function raceFields(race: StoredRace): Race {
  const { checkIns: _checkIns, ...fields } = race;
  return fields;
}

// The units a race can be shown in (D-120). Kept here, not imported, so the functions bundle stays small.
const RACE_UNITS = ["mi", "km"] as const;

export const saveRaceEvent = define("saveRaceEvent", {
  access: access.saveRaceEvent,
  parse: (data) => {
    const input = v.requireObject(data);
    // Each sharing choice left out keeps what is stored; a new race shares neither.
    const sharing = input.shareFields === undefined || input.shareFields === null ? {} : v.requireObject(input.shareFields, "shareFields");
    return {
      name: v.requireString(input, "name", { max: 120 }),
      date: v.requireDateKey(input, "date"),
      notes: v.optionalString(input, "notes", { max: 2000 }),
      units: v.nullableEnum(input, "units", RACE_UNITS),
      goalDistanceMetres: v.nullableNumber(input, "goalDistanceMetres", { min: 1, max: 1_000_000 }),
      goalPaceSecondsPerKm: v.nullableNumber(input, "goalPaceSecondsPerKm", { min: 1, max: 3600 }),
      shareFields: {
        notes: v.optionalBoolean(sharing, "notes"),
        checkIns: v.optionalBoolean(sharing, "checkIns"),
      },
      commentsEnabled: v.optionalBoolean(input, "commentsEnabled"),
      active: v.optionalBoolean(input, "active"),
    };
  },
  run: async (input, caller, deps) => {
    const athleteId = uidOf(caller);
    const now = deps.now();
    const existing = (await deps.db.ref(racePath(athleteId)).get()).val() as StoredRace | null;

    // Notes: omitted keeps the stored note, blank clears it, text replaces it.
    const notes = input.notes === undefined ? existing?.notes : input.notes.trim() || undefined;
    const settings = mergeRaceSettings(existing ?? undefined, input);
    // A race keeps its link once it has one, so a link already shared keeps working.
    const linkId = existing?.linkId ?? deps.newId();
    const race: Race = clean({
      name: input.name.trim(),
      date: input.date,
      notes,
      ...settings,
      linkId,
      shareFields: {
        notes: input.shareFields?.notes ?? existing?.shareFields?.notes ?? false,
        checkIns: input.shareFields?.checkIns ?? existing?.shareFields?.checkIns ?? false,
      },
      // A new race starts with commenting off. An update keeps what is stored unless the owner sent a value.
      commentsEnabled: input.commentsEnabled ?? existing?.commentsEnabled ?? false,
      active: input.active ?? existing?.active ?? true,
      deactivatesAt: raceDeactivationAt(input.date),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });

    // Each field is written at its own path, so the check-ins under the race are not replaced. A field left out of the save
    // is removed (null), not kept: that is how a cleared note or unit is cleared.
    const writes: Record<string, unknown> = {};
    for (const [field, value] of Object.entries(race)) writes[`${racePath(athleteId)}/${field}`] = value;
    for (const field of ["notes", "units", "goalDistanceMetres", "goalPaceSecondsPerKm"] as const) {
      if (race[field] === undefined) writes[`${racePath(athleteId)}/${field}`] = null;
    }
    writes[raceLinkPath(linkId)] = { athleteId } satisfies RaceLink;

    // The plan ends on race day (ADR-027). Saving a race does not make a plan: the plan's end moves only when one exists.
    const plan = (await deps.db.ref(planPath(athleteId)).get()).val() as Plan | null;
    if (plan && race.date < plan.startDate) throw invalidArgument("The race is dated before the plan starts. Move the race or the plan's start.");
    if (plan) {
      writes[`${planPath(athleteId)}/endDate`] = race.date;
      writes[`${planPath(athleteId)}/updatedAt`] = now;
    }

    await deps.db.ref().update(writes);
    return race;
  },
});

export const setCommenting = define("setCommenting", {
  access: access.setCommenting,
  parse: (data) => {
    const input = v.requireObject(data);
    return { commentsEnabled: v.requireBoolean(input, "commentsEnabled") };
  },
  run: async ({ commentsEnabled }, caller, deps) => {
    const athleteId = uidOf(caller);
    const ref = deps.db.ref(racePath(athleteId));
    if (!(await ref.get()).exists()) throw notFound("There is no race yet.");
    await ref.update({ commentsEnabled });
    return { commentsEnabled };
  },
});

export const hideComment = define("hideComment", {
  access: access.hideComment,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      commentId: v.requireId(input, "commentId"),
      status: v.requireEnum(input, "status", ["visible", "hidden"] as const),
    };
  },
  run: async ({ commentId, status }, caller, deps) => {
    const athleteId = uidOf(caller);
    // The race is the owner's, by path. A comment on another owner's race cannot be reached from here.
    if (!(await deps.db.ref(racePath(athleteId)).get()).exists()) throw notFound("There is no race yet.");
    const ref = deps.db.ref(raceCommentPath(athleteId, commentId));
    const comment = (await ref.get()).val() as RaceComment | null;
    if (!comment) throw notFound("This comment was not found.");
    if (comment.status === "deleted") throw failedPrecondition("This comment was deleted.");
    await ref.update({ status });
    return { status };
  },
});

export const postRaceComment = define("postRaceComment", {
  access: access.postRaceComment,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      linkId: v.requireUuid(input, "linkId"),
      authorName: v.requireString(input, "authorName", { max: 60 }),
      text: v.requireString(input, "text", { max: 1000 }),
    };
  },
  run: async ({ linkId, authorName, text }, _caller, deps) => {
    const now = deps.now();
    const { athleteId, race } = await resolveLiveLink(deps, linkId);
    if (!race.commentsEnabled) throw failedPrecondition("Comments are turned off for this race.");

    // The window is a list of recent comment times, updated in one transaction, so two posts at once
    // cannot both pass the limit. A refused post writes nothing.
    const limit = await deps.db.ref(raceCommentLimitPath(linkId)).transaction((current: { times?: number[] } | null) => {
      const recent = (current?.times ?? []).filter((time) => now - time < RACE_COMMENT_LIMITS.dayMs);
      const lastTenMinutes = recent.filter((time) => now - time < RACE_COMMENT_LIMITS.tenMinutesMs).length;
      if (lastTenMinutes >= RACE_COMMENT_LIMITS.perTenMinutes || recent.length >= RACE_COMMENT_LIMITS.perDay) return undefined;
      return { times: [...recent, now] };
    });
    if (!limit.committed) {
      throw resourceExhausted("Too many comments on this link. Try again later.");
    }

    const commentId = deps.newId();
    const comment: RaceComment = {
      id: commentId,
      authorName: authorName.trim(),
      text: text.trim(),
      status: "visible",
      createdAt: now,
    };
    await deps.db.ref(raceCommentPath(athleteId, commentId)).set(clean(comment));
    return { commentId, createdAt: now };
  },
});

export const getRacePublic = define("getRacePublic", {
  access: access.getRacePublic,
  parse: (data) => ({ linkId: v.requireUuid(v.requireObject(data), "linkId") }),
  run: async ({ linkId }, _caller, deps) => {
    const { athleteId, race } = await resolveLiveLink(deps, linkId);
    // Only the projection leaves the function: shared fields, and visible comments (A15).
    const checkIns = Object.values(race.checkIns ?? {});
    const comments = Object.values(((await deps.db.ref(raceCommentsPath(athleteId)).get()).val() ?? {}) as Record<string, RaceComment>);
    return projectPublicRace(raceFields(race), checkIns, comments);
  },
});
