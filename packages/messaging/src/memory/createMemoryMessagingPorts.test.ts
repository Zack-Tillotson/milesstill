import { describe, expect, it } from "vitest";
import { createMemoryMessagingPorts } from "./createMemoryMessagingPorts";
import { buildDemoMessaging, demoIds, demoMessaging, at } from "./demo";
import type { Message } from "../model/records";

const { athlete, coach, logId } = demoIds;

/** Resolves with the first value a subscription delivers. */
function firstValue<T>(subscribe: (onValue: (v: T) => void, onError: (e: Error) => void) => () => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const off = subscribe(
      (value) => {
        off();
        resolve(value);
      },
      (error) => {
        off();
        reject(error);
      },
    );
  });
}

describe("demo data", () => {
  it("has about twelve messages across three days between Sam and Alex", () => {
    const messages = demoMessaging.conversations[athlete];
    expect(messages).toHaveLength(12);
    const days = new Set(messages.map((m) => new Date(m.sentAt).toDateString()));
    expect(days.size).toBe(3);
    expect(new Set(messages.map((m) => m.senderId))).toEqual(new Set([athlete, coach]));
    expect(demoMessaging.coaches[athlete]).toBe(coach);
  });

  it("has comments on one log and three notifications", () => {
    expect(demoMessaging.comments[`${athlete}/${logId}`].length).toBeGreaterThan(0);
    expect(demoMessaging.notifications[athlete]).toHaveLength(3);
  });

  it("puts the comments and the comment link on the log it is given", () => {
    const seed = buildDemoMessaging(new Date(2026, 11, 19, 10, 0), { id: "garmin-2026-12-18", date: "2026-12-18" });
    expect(Object.keys(seed.comments)).toEqual([`${athlete}/garmin-2026-12-18`]);
    expect(seed.notifications[athlete]?.find((n) => n.kind === "comment")?.link).toBe("/app/log/?l=2026-12-18_garmin-2026-12-18");
  });
});

describe("conversation port", () => {
  it("returns the coach for an athlete who has one, and null otherwise", async () => {
    const ports = createMemoryMessagingPorts();
    await expect(ports.conversations.getCoachId(athlete)).resolves.toBe(coach);
    await expect(ports.conversations.getCoachId("nobody")).resolves.toBeNull();
  });

  it("delivers the newest messages, oldest first, up to the limit", async () => {
    const ports = createMemoryMessagingPorts();
    const messages = await firstValue<Message[]>((onValue, onError) =>
      ports.conversations.subscribeMessages(athlete, 5, onValue, onError),
    );
    expect(messages).toHaveLength(5);
    expect(messages.map((m) => m.id)).toEqual(["m08", "m09", "m10", "m11", "m12"]);
  });

  it("sends as the signed-in user and the new message is live to subscribers", async () => {
    const ports = createMemoryMessagingPorts({ currentUserId: coach, conversations: {} });
    const seen: Message[][] = [];
    const off = ports.conversations.subscribeMessages(athlete, 50, (m) => seen.push(m));
    await new Promise((r) => setTimeout(r, 5));
    const sent = await ports.conversations.send({ athleteId: athlete, text: "  See you Monday  " });
    await new Promise((r) => setTimeout(r, 5));
    off();

    expect(sent.senderId).toBe(coach);
    expect(sent.text).toBe("See you Monday");
    expect(seen.at(-1)?.map((m) => m.text)).toEqual(["See you Monday"]);
  });

  it("refuses an empty or over-long message before anything is written", async () => {
    const ports = createMemoryMessagingPorts();
    await expect(ports.conversations.send({ athleteId: athlete, text: "   " })).rejects.toThrow(/Write a message/);
    await expect(ports.conversations.send({ athleteId: athlete, text: "x".repeat(4001) })).rejects.toThrow(/too long/);
  });

  it("refuses to send to an athlete with no coach", async () => {
    const ports = createMemoryMessagingPorts({ coaches: {} });
    await expect(ports.conversations.send({ athleteId: athlete, text: "Hi" })).rejects.toThrow(/no coach/);
  });

  it("fails sends when the behaviour says so", async () => {
    const ports = createMemoryMessagingPorts({ behaviour: { reads: "ok", writes: "fail" } });
    await expect(ports.conversations.send({ athleteId: athlete, text: "Hi" })).rejects.toThrow(/Could not reach/);
  });

  it("reports a read error through onError when the behaviour says so", async () => {
    const ports = createMemoryMessagingPorts({ behaviour: { reads: "error", writes: "ok" } });
    await expect(
      firstValue<Message[]>((onValue, onError) => ports.conversations.subscribeMessages(athlete, 5, onValue, onError)),
    ).rejects.toThrow(/Could not load/);
  });

  it("never settles a pending send", async () => {
    const ports = createMemoryMessagingPorts({ behaviour: { reads: "ok", writes: "pending" } });
    const result = await Promise.race([
      ports.conversations.send({ athleteId: athlete, text: "Hi" }).then(() => "sent"),
      new Promise((r) => setTimeout(() => r("still sending"), 10)),
    ]);
    expect(result).toBe("still sending");
  });
});

describe("comment port", () => {
  it("lists the comments on one log, oldest first", async () => {
    const ports = createMemoryMessagingPorts();
    const comments = await firstValue((onValue, onError) => ports.comments.subscribe(athlete, logId, onValue, onError));
    const times = (comments as { createdAt: number }[]).map((c) => c.createdAt);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(comments).toHaveLength(3);
  });

  it("adds a comment as the signed-in user, with the given display name", async () => {
    const ports = createMemoryMessagingPorts({ currentUserId: athlete, comments: {} });
    const added = await ports.comments.add({ athleteId: athlete, logId, text: "Felt strong", authorDisplayName: "Alex Chen" });
    expect(added).toMatchObject({ authorId: athlete, authorDisplayName: "Alex Chen", text: "Felt strong" });
  });

  it("refuses an empty comment and one over 2000 characters", async () => {
    const ports = createMemoryMessagingPorts();
    await expect(ports.comments.add({ athleteId: athlete, logId, text: " ", authorDisplayName: "A" })).rejects.toThrow();
    await expect(
      ports.comments.add({ athleteId: athlete, logId, text: "x".repeat(2001), authorDisplayName: "A" }),
    ).rejects.toThrow(/too long/);
  });
});

describe("notification port", () => {
  it("lists newest first and marks one read", async () => {
    const ports = createMemoryMessagingPorts();
    const before = await firstValue<{ id: string; readAt?: number; createdAt: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    expect(before.map((n) => n.createdAt)).toEqual([...before.map((n) => n.createdAt)].sort((a, b) => b - a));

    const unread = before.find((n) => n.readAt === undefined);
    expect(unread).toBeDefined();
    await ports.notifications.markRead(athlete, unread!.id);

    const after = await firstValue<{ id: string; readAt?: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    expect(after.find((n) => n.id === unread!.id)?.readAt).toBeGreaterThan(0);
  });

  it("is empty for a user with no notifications", async () => {
    const ports = createMemoryMessagingPorts({ notifications: {} });
    const list = await firstValue<unknown[]>((onValue, onError) => ports.notifications.subscribe(athlete, onValue, onError));
    expect(list).toEqual([]);
  });

  it("dismisses notifications, marking the unread ones read too, and keeps them in the list", async () => {
    const ports = createMemoryMessagingPorts();
    const before = await firstValue<{ id: string; readAt?: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    const unread = before.find((n) => n.readAt === undefined)!;
    const read = before.find((n) => n.readAt !== undefined && n.id !== unread.id)!;
    await ports.notifications.dismiss(athlete, [unread, read]);

    const after = await firstValue<{ id: string; readAt?: number; dismissedAt?: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    expect(after).toHaveLength(before.length);
    expect(after.find((n) => n.id === unread.id)).toMatchObject({ readAt: expect.any(Number), dismissedAt: expect.any(Number) });
    expect(after.find((n) => n.id === read.id)?.readAt).toBe(before.find((n) => n.id === read.id)?.readAt);
    expect(after.find((n) => n.id === read.id)?.dismissedAt).toEqual(expect.any(Number));
  });

  it("does not change readAt on an item already read", async () => {
    const readAt = at(1, 8, 0);
    const ports = createMemoryMessagingPorts();
    await ports.notifications.markRead(athlete, "n03");
    const list = await firstValue<{ id: string; readAt?: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    expect(list.find((n) => n.id === "n03")?.readAt).toBe(readAt);
  });
});

describe("comment photos", () => {
  const photo = { id: "p1", path: "photos/coach-sam/p1", contentType: "image/jpeg" as const, bytes: 1000, width: 800, height: 600 };

  it("adds a comment that is only photos, and keeps the photos on it", async () => {
    const ports = createMemoryMessagingPorts({ comments: {} });
    const added = await ports.comments.add({ athleteId: athlete, logId: "log-x", text: "  ", authorDisplayName: "Sam", attachments: [photo] });
    expect(added).toMatchObject({ text: "", attachments: [photo] });
    const list = await firstValue<{ attachments?: unknown[] }[]>((onValue, onError) => ports.comments.subscribe(athlete, "log-x", onValue, onError));
    expect(list).toHaveLength(1);
    expect(list[0].attachments).toEqual([photo]);
  });

  it("refuses a comment with no text and no photo", async () => {
    const ports = createMemoryMessagingPorts({ comments: {} });
    await expect(ports.comments.add({ athleteId: athlete, logId: "log-x", text: " ", authorDisplayName: "Sam" })).rejects.toThrow(/photo/);
  });
});

