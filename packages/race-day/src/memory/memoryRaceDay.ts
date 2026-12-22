// In-memory Race Day ports. Reads and writes behave like the database and functions: the same rules,
// the same errors, and subscriptions that call back on every change. Used by stories and tests.
import { isDateKey } from "@milesstill/shared";
import type { RaceDayPorts, RaceEventPort, RaceFollowerPort, SaveRaceEventInput } from "../ports";
import { RaceFollowerError } from "../model/errors";
import { ownerComments, sortCheckIns, sortRaceEvents } from "../model/eventList";
import { isRaceLinkLive, mergeEventSettings, projectPublicRace, raceDeactivationAt, type CheckIn, type CheckInInput, type RaceComment, type RaceEvent } from "../model/records";
import { validateCommentDraft } from "../model/followerForm";

export type RaceDaySeed = {
  /** The signed-in athlete. Events created in memory belong to this id. */
  athleteId?: string;
  events?: RaceEvent[];
  /** Check-ins keyed by event id. */
  checkIns?: Record<string, CheckIn[]>;
  /** Comments keyed by event id. */
  comments?: Record<string, RaceComment[]>;
  /** Stories: athlete reads wait forever, or fail. */
  athleteReads?: "ok" | "pending" | "error";
  /** Stories: follower reads wait forever. */
  followerReads?: "ok" | "pending";
  /** Stories: follower posts wait forever, or are rate limited. */
  followerPosts?: "ok" | "pending" | "rate-limited";
  /** The clock. Tests pass a fixed one. */
  now?: () => number;
};

const NEVER = new Promise<never>(() => undefined);

function randomId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
  // Some non-secure contexts have no randomUUID. Only the id needs to be unique here, not secret.
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/[x]/g, () => Math.floor(Math.random() * 16).toString(16));
}

/** Memory ports for the athlete's Race Day pages and the public follower page. */
export function createMemoryRaceDayPorts(seed: RaceDaySeed = {}): RaceDayPorts {
  const athleteId = seed.athleteId ?? "athlete-memory";
  const now = seed.now ?? (() => Date.now());
  const events = new Map((seed.events ?? []).map((e) => [e.id, { ...e }]));
  const checkIns = new Map(Object.entries(seed.checkIns ?? {}).map(([id, list]) => [id, [...list]]));
  const comments = new Map(Object.entries(seed.comments ?? {}).map(([id, list]) => [id, list.map((c) => ({ ...c }))]));
  const listeners = new Set<() => void>();

  // Every write tells every subscription to read its query again. Memory is small, so this is simpler than tracking topics.
  const changed = () => listeners.forEach((listener) => listener());

  function subscribe<T>(read: () => T, onChange: (value: T) => void, onError?: (error: Error) => void, pending = false): () => void {
    if (pending) return () => undefined;
    if (seed.athleteReads === "error") {
      onError?.(new Error("The race data could not be read."));
      return () => undefined;
    }
    const run = () => onChange(read());
    run();
    listeners.add(run);
    return () => {
      listeners.delete(run);
    };
  }

  const athleteFails = seed.athleteReads === "error";
  const athletePending = seed.athleteReads === "pending";

  function requireEvent(eventId: string): RaceEvent {
    const event = events.get(eventId);
    if (!event) throw new Error("That race is not in your list.");
    return event;
  }

  function findComment(eventId: string, commentId: string): RaceComment {
    const found = (comments.get(eventId) ?? []).find((c) => c.id === commentId);
    if (!found) throw new Error("That comment does not exist.");
    return found;
  }

  const events_: RaceEventPort = {
    subscribeEvents(id, onChange, onError) {
      return subscribe(
        () => sortRaceEvents([...events.values()].filter((e) => e.athleteId === id)),
        onChange,
        onError,
        athletePending,
      );
    },

    async getEvent(id, eventId) {
      if (athletePending) return NEVER;
      if (athleteFails) throw new Error("The race data could not be read.");
      const event = events.get(eventId);
      return event && event.athleteId === id ? { ...event } : null;
    },

    async save(input: SaveRaceEventInput) {
      if (!isDateKey(input.date)) throw new Error("The race date is not a real date.");
      const coachNotes = input.coachNotes?.trim() ?? "";
      if (input.eventId === undefined) {
        const settings = mergeEventSettings(undefined, input);
        const created: RaceEvent = {
          id: randomId(),
          athleteId,
          name: input.name,
          date: input.date,
          ...(coachNotes ? { coachNotes } : {}),
          ...withoutUndefined(settings),
          linkId: randomId(),
          shareFields: input.shareFields,
          commentsEnabled: input.commentsEnabled ?? true,
          active: input.active ?? true,
          deactivatesAt: raceDeactivationAt(input.date),
          createdAt: now(),
        };
        events.set(created.id, created);
        changed();
        return { ...created };
      }
      // Omitted notes keep the existing ones. Blank notes clear them.
      const existing = requireEvent(input.eventId);
      const notes = input.coachNotes === undefined ? existing.coachNotes : coachNotes;
      const { coachNotes: _previous, units: _units, goalDistanceMetres: _distance, goalPaceSecondsPerKm: _pace, ...rest } = existing;
      const updated: RaceEvent = {
        ...rest,
        name: input.name,
        date: input.date,
        ...(notes ? { coachNotes: notes } : {}),
        ...withoutUndefined(mergeEventSettings(existing, input)),
        shareFields: input.shareFields,
        commentsEnabled: input.commentsEnabled ?? existing.commentsEnabled,
        active: input.active ?? existing.active,
        deactivatesAt: raceDeactivationAt(input.date),
      };
      events.set(updated.id, updated);
      changed();
      return { ...updated };
    },

    async setCommenting(eventId, commentsEnabled) {
      const event = requireEvent(eventId);
      events.set(eventId, { ...event, commentsEnabled });
      changed();
      return { commentsEnabled };
    },

    subscribeCheckIns(_athleteId, eventId, onChange, onError) {
      return subscribe(
        () => sortCheckIns(checkIns.get(eventId) ?? []),
        onChange,
        onError,
        athletePending,
      );
    },

    async addCheckIn(_athleteId, eventId, input: CheckInInput) {
      requireEvent(eventId);
      const created: CheckIn = { id: randomId(), time: input.time, note: input.note, source: "manual", ...(input.place ? { place: input.place } : {}) };
      checkIns.set(eventId, [...(checkIns.get(eventId) ?? []), created]);
      changed();
      return { ...created };
    },

    subscribeComments(eventId, onChange, onError) {
      return subscribe(() => ownerComments(comments.get(eventId) ?? []), onChange, onError, athletePending);
    },

    async hideComment(eventId, commentId, status) {
      const comment = findComment(eventId, commentId);
      comment.status = status;
      changed();
      return { status };
    },
  };

  const follower: RaceFollowerPort = {
    async getPublic(linkId) {
      if (seed.followerReads === "pending") return NEVER;
      const event = [...events.values()].find((e) => e.linkId === linkId);
      if (!event || !isRaceLinkLive(event, now())) throw new RaceFollowerError("not-found");
      return projectPublicRace(event, checkIns.get(event.id) ?? [], comments.get(event.id) ?? []);
    },

    async postComment({ linkId, authorName, text }) {
      if (seed.followerPosts === "pending") return NEVER;
      const event = [...events.values()].find((e) => e.linkId === linkId);
      if (!event || !isRaceLinkLive(event, now())) throw new RaceFollowerError("not-found");
      if (!event.commentsEnabled) throw new RaceFollowerError("comments-off");
      const check = validateCommentDraft({ authorName, text });
      if (!check.ok) throw new RaceFollowerError("invalid");
      if (seed.followerPosts === "rate-limited") throw new RaceFollowerError("rate-limited");
      const created: RaceComment = {
        id: randomId(),
        eventId: event.id,
        authorName: check.value.authorName,
        text: check.value.text,
        status: "visible",
        createdAt: now(),
      };
      comments.set(event.id, [...(comments.get(event.id) ?? []), created]);
      changed();
      return { commentId: created.id, createdAt: created.createdAt };
    },
  };

  return { events: events_, follower };
}

/** Only the fields that have a value, so a cleared setting is left off the record rather than set to undefined. */
function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as Partial<T>;
}
