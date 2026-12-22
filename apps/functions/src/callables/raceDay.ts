// Race Day callables (contract: packages/race-day/src/contracts.ts). The two public callables take no
// sign-in: the link UUID is the only key a follower has.
import {
  isRaceLinkLive,
  mergeEventSettings,
  projectPublicRace,
  raceDeactivationAt,
  type CheckIn,
  type RaceComment,
  type RaceEvent,
  type RaceLink,
} from "@milesstill/race-day/model";
import type { RaceDayCallables } from "@milesstill/race-day/contracts";
import { raceCommentLimitPath, raceCommentPath, raceCommentsPath, raceEventOwnerPath, raceEventPath, raceLinkPath } from "@milesstill/firebase/paths";
import { callableDefiner } from "../lib/callable";
import { clean, uidOf } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { failedPrecondition, notFound, resourceExhausted } from "../lib/errors";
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

/** An event as stored. Its check-ins are a child path, so an event read also returns them. */
type StoredRaceEvent = RaceEvent & { checkIns?: Record<string, CheckIn> };

/** The live event behind a link. An unknown link, an inactive one, and one past its deactivation are all not-found. */
async function resolveLiveLink(deps: Pick<Deps, "db" | "now">, linkId: string): Promise<{ link: RaceLink; event: StoredRaceEvent }> {
  const link = (await deps.db.ref(raceLinkPath(linkId)).get()).val() as RaceLink | null;
  if (!link) throw notFound("This link is not available.");
  const event = (await deps.db.ref(raceEventPath(link.athleteId, link.eventId)).get()).val() as StoredRaceEvent | null;
  if (!event || !isRaceLinkLive(event, deps.now())) throw notFound("This link is not available.");
  return { link, event };
}

/** The event's own fields, without its check-ins (a child path). */
function eventFields(event: StoredRaceEvent): RaceEvent {
  const { checkIns: _checkIns, ...fields } = event;
  return fields;
}

// The units a race can be shown in (D-120). Kept here, not imported, so the functions bundle stays small.
const RACE_UNITS = ["mi", "km"] as const;

export const saveRaceEvent = define("saveRaceEvent", {
  access: access.saveRaceEvent,
  parse: (data) => {
    const input = v.requireObject(data);
    const shareFields = v.requireObject(input.shareFields, "shareFields");
    return {
      eventId: v.optionalId(input, "eventId"),
      name: v.requireString(input, "name", { max: 120 }),
      date: v.requireDateKey(input, "date"),
      coachNotes: v.optionalString(input, "coachNotes", { max: 2000 }),
      units: v.nullableEnum(input, "units", RACE_UNITS),
      goalDistanceMetres: v.nullableNumber(input, "goalDistanceMetres", { min: 1, max: 1_000_000 }),
      goalPaceSecondsPerKm: v.nullableNumber(input, "goalPaceSecondsPerKm", { min: 1, max: 3600 }),
      shareFields: {
        notes: v.requireBoolean(shareFields, "notes"),
        checkIns: v.requireBoolean(shareFields, "checkIns"),
      },
      commentsEnabled: v.optionalBoolean(input, "commentsEnabled"),
      active: v.optionalBoolean(input, "active"),
    };
  },
  run: async (input, caller, deps) => {
    const athleteId = uidOf(caller);
    const now = deps.now();
    const coachNotes = input.coachNotes?.trim() || undefined;

    if (input.eventId) {
      const eventId = input.eventId;
      const existing = (await deps.db.ref(raceEventPath(athleteId, eventId)).get()).val() as StoredRaceEvent | null;
      if (!existing) throw notFound("This race event was not found.");
      // Updates only the event's own fields. The check-ins under it are left as they are.
      // Coach notes: omitted keeps the stored note, blank clears it, text replaces it.
      const nextNotes = input.coachNotes === undefined ? existing.coachNotes : input.coachNotes.trim() || undefined;
      const settings = mergeEventSettings(existing, input);
      const event: RaceEvent = clean({
        ...eventFields(existing),
        name: input.name.trim(),
        date: input.date,
        coachNotes: nextNotes,
        ...settings,
        shareFields: input.shareFields,
        commentsEnabled: input.commentsEnabled ?? existing.commentsEnabled,
        active: input.active ?? existing.active,
        deactivatesAt: raceDeactivationAt(input.date),
      });
      // A missing note is sent as null, which removes the field in the update.
      // Missing settings are sent as null, which removes them in the update. Otherwise the stored value would stay.
      await deps.db
        .ref(raceEventPath(athleteId, eventId))
        .update(clean({ ...event, coachNotes: nextNotes ?? null, units: settings.units ?? null, goalDistanceMetres: settings.goalDistanceMetres ?? null, goalPaceSecondsPerKm: settings.goalPaceSecondsPerKm ?? null }));
      return event;
    }

    // A new event gets its own id and a link UUID the athlete shares offline (A3). Commenting starts off.
    const eventId = deps.newId();
    const linkId = deps.newId();
    const settings = mergeEventSettings(undefined, input);
    const event: RaceEvent = clean({
      id: eventId,
      athleteId,
      name: input.name.trim(),
      date: input.date,
      coachNotes,
      ...settings,
      linkId,
      shareFields: input.shareFields,
      commentsEnabled: input.commentsEnabled ?? false,
      active: input.active ?? true,
      deactivatesAt: raceDeactivationAt(input.date),
      createdAt: now,
    });
    const link: RaceLink = { athleteId, eventId };
    // The event, its link, and the event's owner (the rules read the owner to find an event's athlete) in one update.
    await deps.db.ref().update({
      [raceEventPath(athleteId, eventId)]: event,
      [raceLinkPath(linkId)]: link,
      [raceEventOwnerPath(eventId)]: athleteId,
    });
    return event;
  },
});

export const setCommenting = define("setCommenting", {
  access: access.setCommenting,
  parse: (data) => {
    const input = v.requireObject(data);
    return { eventId: v.requireId(input, "eventId"), commentsEnabled: v.requireBoolean(input, "commentsEnabled") };
  },
  run: async ({ eventId, commentsEnabled }, caller, deps) => {
    const athleteId = uidOf(caller);
    const ref = deps.db.ref(raceEventPath(athleteId, eventId));
    if (!(await ref.get()).exists()) throw notFound("This race event was not found.");
    await ref.update({ commentsEnabled });
    return { commentsEnabled };
  },
});

export const hideComment = define("hideComment", {
  access: access.hideComment,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      eventId: v.requireId(input, "eventId"),
      commentId: v.requireId(input, "commentId"),
      status: v.requireEnum(input, "status", ["visible", "hidden"] as const),
    };
  },
  run: async ({ eventId, commentId, status }, caller, deps) => {
    const athleteId = uidOf(caller);
    // The event is the athlete's own, by path. A comment under another event cannot be reached from here.
    if (!(await deps.db.ref(raceEventPath(athleteId, eventId)).get()).exists()) throw notFound("This race event was not found.");
    const ref = deps.db.ref(raceCommentPath(eventId, commentId));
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
    const { link, event } = await resolveLiveLink(deps, linkId);
    if (!event.commentsEnabled) throw failedPrecondition("Comments are turned off for this event.");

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
      eventId: link.eventId,
      authorName: authorName.trim(),
      text: text.trim(),
      status: "visible",
      createdAt: now,
    };
    await deps.db.ref(raceCommentPath(link.eventId, commentId)).set(clean(comment));
    return { commentId, createdAt: now };
  },
});

export const getRacePublic = define("getRacePublic", {
  access: access.getRacePublic,
  parse: (data) => ({ linkId: v.requireUuid(v.requireObject(data), "linkId") }),
  run: async ({ linkId }, _caller, deps) => {
    const { link, event } = await resolveLiveLink(deps, linkId);
    // Only the projection leaves the function: shared fields, and visible comments (A15).
    const checkIns = Object.values(event.checkIns ?? {});
    const comments = Object.values(
      ((await deps.db.ref(raceCommentsPath(link.eventId)).get()).val() ?? {}) as Record<string, RaceComment>,
    );
    return projectPublicRace(event, checkIns, comments);
  },
});
