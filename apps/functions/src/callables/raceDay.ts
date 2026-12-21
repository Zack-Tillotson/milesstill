// Race Day callables (contract: packages/race-day/src/contracts.ts). The two public callables take no
// sign-in: the link UUID is the only key a follower has.
import { type RaceDayCallables } from "@milestill/race-day";
import { callableDefiner } from "../lib/callable";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<RaceDayCallables>();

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
      shareFields: {
        notes: v.requireBoolean(shareFields, "notes"),
        checkIns: v.requireBoolean(shareFields, "checkIns"),
      },
      commentsEnabled: v.optionalBoolean(input, "commentsEnabled"),
      active: v.optionalBoolean(input, "active"),
    };
  },
});

export const setCommenting = define("setCommenting", {
  access: access.setCommenting,
  parse: (data) => {
    const input = v.requireObject(data);
    return { eventId: v.requireId(input, "eventId"), commentsEnabled: v.requireBoolean(input, "commentsEnabled") };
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
});

export const getRacePublic = define("getRacePublic", {
  access: access.getRacePublic,
  parse: (data) => ({ linkId: v.requireUuid(v.requireObject(data), "linkId") }),
});
