import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set, update } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const meta = { athleteId: ATHLETE, coachId: COACH, lastMessageAt: 1_700_000_000_000, lastMessageBy: ATHLETE };
const message = (senderId: string, overrides: Record<string, unknown> = {}) => ({
  id: "m-1",
  senderId,
  text: "Long run is on for Sunday.",
  sentAt: 1_700_000_000_000,
  ...overrides,
});
const msgPath = (id = "m-1") => `conversations/${ATHLETE}/messages/${id}`;
const comment = (authorId: string, overrides: Record<string, unknown> = {}) => ({
  id: "c-1",
  authorId,
  authorDisplayName: "Sam",
  text: "Nice split.",
  createdAt: 1_700_000_000_000,
  ...overrides,
});
const commentPath = (id = "c-1") => `comments/${ATHLETE}/log-1/${id}`;

describe("conversations: the athlete and their active coach read and write", () => {
  it("lets both participants read the conversation", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`conversations/${ATHLETE}/meta`]: meta });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `conversations/${ATHLETE}`)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `conversations/${ATHLETE}`)));
  });

  it("refuses another coach, another athlete, a suspended participant, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`conversations/${ATHLETE}/meta`]: meta });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `conversations/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `conversations/${ATHLETE}`)));
    await assertFails(get(ref(t.as(ATHLETE, claims.suspendedAthlete), `conversations/${ATHLETE}`)));
    await assertFails(get(ref(t.anon(), `conversations/${ATHLETE}`)));
  });

  it("lets the athlete and the coach send a message, with the sender's own id", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), msgPath("m-1")), message(ATHLETE)));
    await assertSucceeds(set(ref(t.as(COACH, claims.coach), msgPath("m-2")), message(COACH, { id: "m-2" })));
  });

  it("refuses a message whose senderId is not the writer", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), msgPath()), message(COACH)));
    await assertFails(set(ref(t.as(COACH, claims.coach), msgPath()), message(ATHLETE)));
  });

  it("refuses a message from the other coach or the other athlete", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertFails(set(ref(t.as(OTHER_COACH, claims.coach), msgPath()), message(OTHER_COACH)));
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), msgPath()), message(OTHER_ATHLETE)));
  });

  it("refuses a message from an athlete whose coach relationship has ended, or from a coach whose has ended", async () => {
    await t.seed(relationship(COACH, ATHLETE, "ended"));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), msgPath()), message(ATHLETE)));
    await assertFails(set(ref(t.as(COACH, claims.coach), msgPath()), message(COACH)));
  });

  it("refuses a suspended or pending coach and a signed-out visitor", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertFails(set(ref(t.as(COACH, claims.suspendedCoach), msgPath()), message(COACH)));
    await assertFails(set(ref(t.as(COACH, claims.pendingCoach), msgPath()), message(COACH)));
    await assertFails(set(ref(t.anon(), msgPath()), message(ATHLETE)));
  });

  it("enforces the message length: 1 to 4000 characters, not only spaces", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, msgPath("m-1")), message(ATHLETE, { text: "m".repeat(4000) })));
    await assertFails(set(ref(athlete, msgPath("m-2")), message(ATHLETE, { text: "m".repeat(4001) })));
    await assertFails(set(ref(athlete, msgPath("m-3")), message(ATHLETE, { text: "" })));
    await assertFails(set(ref(athlete, msgPath("m-4")), message(ATHLETE, { text: "     " })));
  });

  it("refuses a message with fields it does not know, or with a wrong id", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(athlete, msgPath()), message(ATHLETE, { edited: true })));
    await assertFails(set(ref(athlete, msgPath()), message(ATHLETE, { id: "other" })));
  });

  it("keeps a sent message: it cannot be changed or removed", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [msgPath()]: message(ATHLETE) });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), msgPath()), message(ATHLETE, { text: "changed" })));
    await assertFails(set(ref(t.as(COACH, claims.coach), msgPath()), null));
  });

  it("lets a participant update the conversation summary, and refuses a summary written by someone else", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [`conversations/${ATHLETE}/meta`]: meta });
    await assertSucceeds(update(ref(t.as(COACH, claims.coach), `conversations/${ATHLETE}/meta`), { lastMessageAt: 2, lastMessageBy: COACH }));
    await assertFails(update(ref(t.as(COACH, claims.coach), `conversations/${ATHLETE}/meta`), { lastMessageBy: ATHLETE }));
    await assertFails(update(ref(t.as(OTHER_COACH, claims.coach), `conversations/${ATHLETE}/meta`), { lastMessageAt: 3 }));
  });
});

describe("log comments: the athlete and their active coach", () => {
  it("lets both participants read and post a comment under their own id", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-1")), comment(ATHLETE)));
    await assertSucceeds(set(ref(t.as(COACH, claims.coach), commentPath("c-2")), comment(COACH, { id: "c-2", authorDisplayName: "Coach" })));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `comments/${ATHLETE}/log-1`)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `comments/${ATHLETE}/log-1`)));
  });

  it("refuses a comment under another author's id, and an edit to an existing comment", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [commentPath()]: comment(ATHLETE) });
    await assertFails(set(ref(t.as(COACH, claims.coach), commentPath("c-2")), comment(ATHLETE, { id: "c-2" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), commentPath()), comment(ATHLETE, { text: "edited" })));
  });

  it("enforces the comment length: 1 to 2000 characters", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    const athlete = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(athlete, commentPath("c-1")), comment(ATHLETE, { text: "c".repeat(2000) })));
    await assertFails(set(ref(athlete, commentPath("c-2")), comment(ATHLETE, { text: "c".repeat(2001) })));
    await assertFails(set(ref(athlete, commentPath("c-3")), comment(ATHLETE, { text: "   " })));
  });

  it("refuses a different coach, a different athlete, and a signed-out visitor, for reads and writes", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [commentPath()]: comment(ATHLETE) });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `comments/${ATHLETE}/log-1`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `comments/${ATHLETE}/log-1`)));
    await assertFails(get(ref(t.anon(), `comments/${ATHLETE}/log-1`)));
    await assertFails(set(ref(t.as(OTHER_COACH, claims.coach), commentPath("c-2")), comment(OTHER_COACH, { id: "c-2" })));
  });
});

describe("notifications: the owner reads them, marks them read, and dismisses them", () => {
  const notification = { id: "n-1", kind: "message", title: "New message", body: "From Coach", link: "/app/messages", createdAt: 1 };
  const path = (uid = ATHLETE) => `notifications/${uid}/n-1`;

  it("lets the owner read their notifications", async () => {
    await t.seed({ [path()]: notification });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path())));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `notifications/${ATHLETE}`)));
  });

  it("refuses another user, the coach, and a signed-out visitor reading them", async () => {
    await t.seed({ [path()]: notification });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path())));
    await assertFails(get(ref(t.as(COACH, claims.coach), path())));
    await assertFails(get(ref(t.anon(), path())));
  });

  it("lets the owner set readAt, once", async () => {
    await t.seed({ [path()]: notification });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), `${path()}/readAt`), 1_700_000_000_500));
  });

  it("lets the owner dismiss a read notification, once", async () => {
    await t.seed({ [path()]: { ...notification, readAt: 1 } });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertSucceeds(set(ref(owner, `${path()}/dismissedAt`), 2));
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), 3));
  });

  it("lets the owner mark an unread notification read and dismissed in one write", async () => {
    await t.seed({ [path()]: notification });
    await assertSucceeds(
      update(ref(t.as(ATHLETE, claims.athlete), path()), { readAt: 1_700_000_000_500, dismissedAt: 1_700_000_000_500 }),
    );
  });

  it("refuses dismissing a notification that is unread, changing a dismissed time, or setting a non-number", async () => {
    await t.seed({ [path()]: notification });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), 2));
    await t.seed({ [path()]: { ...notification, readAt: 1, dismissedAt: 2 } });
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), 3));
    await assertFails(set(ref(owner, `${path()}/dismissedAt`), "gone"));
  });

  it("refuses another user or the coach dismissing someone else's notification", async () => {
    await t.seed({ [path()]: { ...notification, readAt: 1 } });
    await assertFails(set(ref(t.as(COACH, claims.coach), `${path()}/dismissedAt`), 2));
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), `${path()}/dismissedAt`), 2));
  });

  it("refuses changing anything but readAt and dismissedAt, deleting, or creating a notification", async () => {
    await t.seed({ [path()]: notification });
    const owner = t.as(ATHLETE, claims.athlete);
    await assertFails(set(ref(owner, `${path()}/title`), "Changed"));
    await assertFails(set(ref(owner, `${path()}/body`), null));
    await assertFails(set(ref(owner, path()), { ...notification, readAt: 1, kind: "plan" }));
    await assertFails(set(ref(owner, path()), null));
    await assertFails(set(ref(owner, path("n-2")), { ...notification, id: "n-2", readAt: 1 }));
  });

  it("refuses changing a read time that is already set, or setting it to a non-number", async () => {
    await t.seed({ [path()]: { ...notification, readAt: 1 } });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${path()}/readAt`), 2));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `${path()}/readAt`), "yesterday"));
  });

  it("refuses a coach or a function-less client writing notifications for someone else", async () => {
    await t.seed({ [path()]: notification });
    await assertFails(set(ref(t.as(COACH, claims.coach), `${path()}/readAt`), 1));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `notifications/${OTHER_ATHLETE}/n-9`), { ...notification, id: "n-9" }));
  });
});

describe("log comments: photos", () => {
  const photo = (id: string, uid: string, overrides: Record<string, unknown> = {}) => ({
    id,
    path: `photos/${uid}/${id}`,
    contentType: "image/jpeg",
    bytes: 120_000,
    width: 800,
    height: 600,
    ...overrides,
  });
  const noText = (authorId: string, attachments: Record<string, unknown>, id = "c-1") => {
    const { text: _text, ...rest } = comment(authorId, { id });
    return { ...rest, attachments };
  };

  it("lets the athlete post a comment that is only photos, and the coach one with text and photos", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-1")), noText(ATHLETE, { "0": photo("p1", ATHLETE) })));
    await assertSucceeds(
      set(ref(t.as(COACH, claims.coach), commentPath("c-2")), comment(COACH, { id: "c-2", authorDisplayName: "Coach", attachments: { "0": photo("p2", COACH) } })),
    );
  });

  it("still refuses a comment with neither text nor a photo", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    const { text: _text, ...bare } = comment(ATHLETE);
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-1")), bare));
  });

  it("refuses a photo that is in someone else's folder, so a coach cannot post the athlete's photo or the reverse", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-1")), noText(ATHLETE, { "0": photo("p1", COACH) })));
    await assertFails(set(ref(t.as(COACH, claims.coach), commentPath("c-2")), noText(COACH, { "0": photo("p2", ATHLETE) }, "c-2")));
  });

  it("allows four photos and refuses a fifth, which has no slot", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    const four = Object.fromEntries(["a", "b", "c", "d"].map((id, i) => [String(i), photo(id, ATHLETE)]));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-1")), noText(ATHLETE, four)));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-2")), noText(ATHLETE, { ...four, "4": photo("e", ATHLETE) }, "c-2")));
  });

  it("refuses a photo the storage rules would refuse", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    for (const bad of [{ contentType: "image/svg+xml" }, { bytes: 5 * 1024 * 1024 + 1 }, { width: 0 }]) {
      await assertFails(set(ref(t.as(ATHLETE, claims.athlete), commentPath("c-1")), noText(ATHLETE, { "0": photo("p1", ATHLETE, bad) })));
    }
  });
});

