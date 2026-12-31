// In-memory Race Day ports. Reads and writes behave like the database and functions: the same rules,
// the same errors, and subscriptions that call back on every change. Used by stories and tests.
import { isDateKey } from "@milesstill/shared";
import type { RaceDayPorts, RaceFollowerPort, RacePort, SaveRaceEventInput } from "../ports";
import { RaceFollowerError } from "../model/errors";
import { ownerComments, sortCheckIns } from "../model/ordering";
import { isRaceLinkLive, mergeRaceSettings, projectPublicRace, raceDeactivationAt, type CheckIn, type CheckInInput, type Race, type RaceComment } from "../model/records";
import { validateCommentDraft } from "../model/followerForm";

export type RaceDaySeed = {
  /** The signed-in owner. The race in memory belongs to this id. */
  athleteId?: string;
  /** The owner's one race. Null or missing: no race is saved yet. */
  race?: Race | null;
  checkIns?: CheckIn[];
  comments?: RaceComment[];
  /** Stories: owner reads wait forever, or fail. */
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

/** Memory ports for the owner's Race Day page and the public follower page. */
export function createMemoryRaceDayPorts(seed: RaceDaySeed = {}): RaceDayPorts {
  const owner = seed.athleteId ?? "athlete-memory";
  const now = seed.now ?? (() => Date.now());
  let race: Race | null = seed.race ? { ...seed.race } : null;
  let checkIns: CheckIn[] = [...(seed.checkIns ?? [])];
  let comments: RaceComment[] = (seed.comments ?? []).map((c) => ({ ...c }));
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

  function requireRace(): Race {
    if (!race) throw new Error("There is no race yet.");
    return race;
  }

  const raceApi: RacePort = {
    async get(id) {
      if (athletePending) return NEVER;
      if (athleteFails) throw new Error("The race data could not be read.");
      return id === owner && race ? { ...race } : null;
    },

    async save(input: SaveRaceEventInput) {
      if (!isDateKey(input.date)) throw new Error("The race date is not a real date.");
      const notes = input.notes?.trim() ?? "";
      if (race === null) {
        const settings = mergeRaceSettings(undefined, input);
        const created: Race = {
          name: input.name,
          date: input.date,
          ...(notes ? { notes } : {}),
          ...withoutUndefined(settings),
          linkId: randomId(),
          shareFields: { notes: input.shareFields?.notes ?? false, checkIns: input.shareFields?.checkIns ?? false },
          commentsEnabled: input.commentsEnabled ?? true,
          active: input.active ?? true,
          deactivatesAt: raceDeactivationAt(input.date),
          createdAt: now(),
          updatedAt: now(),
        };
        race = created;
        changed();
        return { ...created };
      }
      // Omitted notes keep the existing ones. Blank notes clear them.
      const existing = race;
      const kept = input.notes === undefined ? existing.notes : notes;
      const { notes: _previous, units: _units, goalDistanceMetres: _distance, goalPaceSecondsPerKm: _pace, ...rest } = existing;
      const updated: Race = {
        ...rest,
        name: input.name,
        date: input.date,
        ...(kept ? { notes: kept } : {}),
        ...withoutUndefined(mergeRaceSettings(existing, input)),
        shareFields: {
          notes: input.shareFields?.notes ?? existing.shareFields.notes,
          checkIns: input.shareFields?.checkIns ?? existing.shareFields.checkIns,
        },
        commentsEnabled: input.commentsEnabled ?? existing.commentsEnabled,
        active: input.active ?? existing.active,
        deactivatesAt: raceDeactivationAt(input.date),
        updatedAt: now(),
      };
      race = updated;
      changed();
      return { ...updated };
    },

    async setCommenting(commentsEnabled) {
      race = { ...requireRace(), commentsEnabled };
      changed();
      return { commentsEnabled };
    },

    subscribeCheckIns(id, onChange, onError) {
      return subscribe(() => sortCheckIns(id === owner ? checkIns : []), onChange, onError, athletePending);
    },

    async addCheckIn(_athleteId, input: CheckInInput) {
      requireRace();
      const created: CheckIn = { id: randomId(), time: input.time, note: input.note, source: "manual", ...(input.place ? { place: input.place } : {}) };
      checkIns = [...checkIns, created];
      changed();
      return { ...created };
    },

    subscribeComments(id, onChange, onError) {
      return subscribe(() => ownerComments(id === owner ? comments : []), onChange, onError, athletePending);
    },

    async hideComment(commentId, status) {
      if (!comments.some((c) => c.id === commentId)) throw new Error("That comment does not exist.");
      comments = comments.map((c) => (c.id === commentId ? { ...c, status } : c));
      changed();
      return { status };
    },
  };

  const follower: RaceFollowerPort = {
    async getPublic(linkId) {
      if (seed.followerReads === "pending") return NEVER;
      if (!race || race.linkId !== linkId || !isRaceLinkLive(race, now())) throw new RaceFollowerError("not-found");
      return projectPublicRace(race, checkIns, comments);
    },

    async postComment({ linkId, authorName, text }) {
      if (seed.followerPosts === "pending") return NEVER;
      if (!race || race.linkId !== linkId || !isRaceLinkLive(race, now())) throw new RaceFollowerError("not-found");
      if (!race.commentsEnabled) throw new RaceFollowerError("comments-off");
      const check = validateCommentDraft({ authorName, text });
      if (!check.ok) throw new RaceFollowerError("invalid");
      if (seed.followerPosts === "rate-limited") throw new RaceFollowerError("rate-limited");
      const created: RaceComment = {
        id: randomId(),
        authorName: check.value.authorName,
        text: check.value.text,
        status: "visible",
        createdAt: now(),
      };
      comments = [...comments, created];
      changed();
      return { commentId: created.id, createdAt: created.createdAt };
    },
  };

  return { race: raceApi, follower };
}

/** Only the fields that have a value, so a cleared setting is left off the record rather than set to undefined. */
function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as Partial<T>;
}
