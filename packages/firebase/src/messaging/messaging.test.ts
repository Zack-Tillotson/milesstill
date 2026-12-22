import { describe, expect, it } from "vitest";
import { messagingPortsOver } from "./index";
import type { MessagingStore } from "./store";
import type { Message, LogComment, AppNotification } from "@milesstill/messaging";
import { attachmentPath, type Attachment } from "@milesstill/media/model";

type Write = Record<string, unknown>;

/**
 * A fake of the database operations, keyed by full path. Reads build the nested value from the flat keys, the way the
 * database returns a subtree. Writes are recorded, so tests can check the paths in each update.
 */
function fakeStore(initial: Record<string, unknown> = {}) {
  const values = new Map<string, unknown>(Object.entries(initial));
  const writes: Write[] = [];
  const watchers: { path: string; limit?: number; deliver: (v: unknown) => void }[] = [];
  let keys = 0;

  function tree(prefix: string): unknown {
    if (values.has(prefix)) return values.get(prefix);
    const kids = new Map<string, unknown>();
    for (const key of values.keys()) {
      if (!key.startsWith(`${prefix}/`)) continue;
      const first = key.slice(prefix.length + 1).split("/")[0];
      if (!kids.has(first)) kids.set(first, tree(`${prefix}/${first}`));
    }
    return kids.size === 0 ? null : Object.fromEntries(kids);
  }

  function limited(path: string, limit?: number): unknown {
    const value = tree(path);
    if (!limit || typeof value !== "object" || value === null) return value;
    const entries = Object.entries(value);
    return Object.fromEntries(entries.slice(-limit));
  }

  function notify(written: string) {
    for (const w of watchers) {
      const related = written === w.path || written.startsWith(`${w.path}/`) || w.path.startsWith(`${written}/`);
      if (related) queueMicrotask(() => w.deliver(limited(w.path, w.limit)));
    }
  }

  const store: MessagingStore = {
    newKey: () => `k${++keys}`,
    read: async (path) => tree(path),
    watch(path, options, deliver) {
      const entry = { path, limit: options.limit, deliver };
      watchers.push(entry);
      queueMicrotask(() => deliver(limited(path, options.limit)));
      return () => {
        watchers.splice(watchers.indexOf(entry), 1);
      };
    },
    write: async (update) => {
      writes.push(update);
      for (const [path, value] of Object.entries(update)) {
        for (const key of [...values.keys()]) if (key === path || key.startsWith(`${path}/`)) values.delete(key);
        if (value !== null) values.set(path, JSON.parse(JSON.stringify(value)));
        notify(path);
      }
    },
  };
  return { store, writes, values };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

const coachOf = { "athleteCoach/ath1": "coach1" };

describe("getCoachId", () => {
  it("returns the coach id from athleteCoach", async () => {
    const { store } = fakeStore(coachOf);
    await expect(messagingPortsOver(store, "ath1").conversations.getCoachId("ath1")).resolves.toBe("coach1");
  });

  it("returns null when the athlete has no coach", async () => {
    const { store } = fakeStore();
    await expect(messagingPortsOver(store, "ath1").conversations.getCoachId("ath1")).resolves.toBeNull();
  });
});

describe("send", () => {
  it("writes the message and the conversation meta in one update", async () => {
    const { store, writes } = fakeStore(coachOf);
    const ports = messagingPortsOver(store, "ath1");
    const sent = await ports.conversations.send({ athleteId: "ath1", text: "  Easy week  " });

    expect(writes).toHaveLength(1);
    expect(Object.keys(writes[0]).sort()).toEqual([
      "conversations/ath1/messages/k1",
      "conversations/ath1/meta",
    ].sort());
    expect(writes[0]["conversations/ath1/messages/k1"]).toEqual({
      id: "k1",
      senderId: "ath1",
      text: "Easy week",
      sentAt: sent.sentAt,
    });
    expect(writes[0]["conversations/ath1/meta"]).toEqual({
      athleteId: "ath1",
      coachId: "coach1",
      lastMessageAt: sent.sentAt,
      lastMessageBy: "ath1",
    });
  });

  it("sends as the signed-in user, so a coach's message names the coach as sender", async () => {
    const { store, writes } = fakeStore(coachOf);
    await messagingPortsOver(store, "coach1").conversations.send({ athleteId: "ath1", text: "Hello" });
    const meta = writes[0]["conversations/ath1/meta"] as { lastMessageBy: string };
    const message = writes[0]["conversations/ath1/messages/k1"] as { senderId: string };
    expect(message.senderId).toBe("coach1");
    expect(meta.lastMessageBy).toBe("coach1");
  });

  it("writes nothing for a blank or over-long message", async () => {
    const { store, writes } = fakeStore(coachOf);
    const ports = messagingPortsOver(store, "ath1");
    await expect(ports.conversations.send({ athleteId: "ath1", text: "   " })).rejects.toThrow(/Write a message/);
    await expect(ports.conversations.send({ athleteId: "ath1", text: "x".repeat(4001) })).rejects.toThrow(/too long/);
    expect(writes).toHaveLength(0);
  });

  it("refuses to send when the athlete has no coach, and writes nothing", async () => {
    const { store, writes } = fakeStore();
    await expect(messagingPortsOver(store, "ath1").conversations.send({ athleteId: "ath1", text: "Hi" })).rejects.toThrow(
      /no coach/,
    );
    expect(writes).toHaveLength(0);
  });

  it("accepts a message of exactly the limit", async () => {
    const { store } = fakeStore(coachOf);
    const sent = await messagingPortsOver(store, "ath1").conversations.send({ athleteId: "ath1", text: "x".repeat(4000) });
    expect(sent.text).toHaveLength(4000);
  });
});

describe("subscribeMessages", () => {
  it("maps the stored children to messages, oldest first, and skips malformed ones", async () => {
    const { store } = fakeStore({
      ...coachOf,
      "conversations/ath1/messages/b": { senderId: "coach1", text: "Second", sentAt: 2000 },
      "conversations/ath1/messages/a": { senderId: "ath1", text: "First", sentAt: 1000 },
      "conversations/ath1/messages/bad": { senderId: "ath1", text: 42, sentAt: 3000 },
      "conversations/ath1/meta": { athleteId: "ath1", coachId: "coach1", lastMessageAt: 2000, lastMessageBy: "coach1" },
    });
    const seen: Message[][] = [];
    const off = messagingPortsOver(store, "ath1").conversations.subscribeMessages("ath1", 200, (m) => seen.push(m));
    await flush();
    off();
    expect(seen[0].map((m) => m.text)).toEqual(["First", "Second"]);
  });

  it("delivers a message sent after subscribing", async () => {
    const { store } = fakeStore(coachOf);
    const ports = messagingPortsOver(store, "ath1");
    const seen: Message[][] = [];
    const off = ports.conversations.subscribeMessages("ath1", 200, (m) => seen.push(m));
    await flush();
    await ports.conversations.send({ athleteId: "ath1", text: "Ping" });
    await flush();
    off();
    expect(seen.at(-1)?.map((m) => m.text)).toEqual(["Ping"]);
  });

  it("stops delivering after unsubscribe", async () => {
    const { store } = fakeStore(coachOf);
    const ports = messagingPortsOver(store, "ath1");
    const seen: Message[][] = [];
    const off = ports.conversations.subscribeMessages("ath1", 200, (m) => seen.push(m));
    await flush();
    off();
    const before = seen.length;
    await ports.conversations.send({ athleteId: "ath1", text: "Later" });
    await flush();
    expect(seen.length).toBe(before);
  });
});

describe("comments", () => {
  it("adds a comment as the signed-in user with the given name", async () => {
    const { store, writes } = fakeStore();
    const comment = await messagingPortsOver(store, "coach1").comments.add({
      athleteId: "ath1",
      logId: "log1",
      text: "Good pace",
      authorDisplayName: "  Sam Rivera ",
    });
    expect(writes).toHaveLength(1);
    expect(writes[0]["comments/ath1/log1/k1"]).toEqual({
      id: "k1",
      authorId: "coach1",
      authorDisplayName: "Sam Rivera",
      text: "Good pace",
      createdAt: comment.createdAt,
    });
  });

  it("refuses a blank comment, a comment over 2000 characters, and a blank name", async () => {
    const { store, writes } = fakeStore();
    const ports = messagingPortsOver(store, "coach1");
    await expect(ports.comments.add({ athleteId: "ath1", logId: "l", text: " ", authorDisplayName: "A" })).rejects.toThrow();
    await expect(
      ports.comments.add({ athleteId: "ath1", logId: "l", text: "x".repeat(2001), authorDisplayName: "A" }),
    ).rejects.toThrow(/too long/);
    await expect(ports.comments.add({ athleteId: "ath1", logId: "l", text: "ok", authorDisplayName: "  " })).rejects.toThrow(
      /needs a name/,
    );
    expect(writes).toHaveLength(0);
  });

  it("maps comments on one log, oldest first", async () => {
    const { store } = fakeStore({
      "comments/ath1/log1/c2": { authorId: "ath1", authorDisplayName: "Alex Chen", text: "Second", createdAt: 20 },
      "comments/ath1/log1/c1": { authorId: "coach1", authorDisplayName: "Sam Rivera", text: "First", createdAt: 10 },
      "comments/ath1/log2/c3": { authorId: "coach1", authorDisplayName: "Sam Rivera", text: "Other log", createdAt: 5 },
    });
    const seen: LogComment[][] = [];
    const off = messagingPortsOver(store, "ath1").comments.subscribe("ath1", "log1", (c) => seen.push(c));
    await flush();
    off();
    expect(seen[0].map((c) => c.text)).toEqual(["First", "Second"]);
  });
});

describe("notifications", () => {
  const notifications = {
    "notifications/ath1/n1": { kind: "message", title: "Sam sent you a message", createdAt: 100 },
    "notifications/ath1/n2": { kind: "comment", title: "Comment", body: "Nice", link: "/app/log/?w=x", createdAt: 300, readAt: 301 },
    "notifications/ath1/n3": { kind: "email", title: "Unknown kind", createdAt: 200 },
  };

  it("maps notifications newest first, with only known kinds", async () => {
    const { store } = fakeStore(notifications);
    const seen: AppNotification[][] = [];
    const off = messagingPortsOver(store, "ath1").notifications.subscribe("ath1", (n) => seen.push(n));
    await flush();
    off();
    expect(seen[0].map((n) => n.id)).toEqual(["n2", "n1"]);
    expect(seen[0][0]).toMatchObject({ body: "Nice", link: "/app/log/?w=x", readAt: 301 });
    expect(seen[0][1].readAt).toBeUndefined();
  });

  it("dismisses an unread notification with its readAt and dismissedAt in one write", async () => {
    const { store, writes } = fakeStore(notifications);
    await messagingPortsOver(store, "ath1").notifications.dismiss("ath1", [{ id: "n1", readAt: undefined }]);
    expect(writes).toHaveLength(1);
    expect(Object.keys(writes[0]).sort()).toEqual(["notifications/ath1/n1/dismissedAt", "notifications/ath1/n1/readAt"]);
  });

  it("dismisses a read notification by writing only its dismissedAt", async () => {
    const { store, writes } = fakeStore(notifications);
    await messagingPortsOver(store, "ath1").notifications.dismiss("ath1", [{ id: "n2", readAt: 301 }]);
    expect(Object.keys(writes[0])).toEqual(["notifications/ath1/n2/dismissedAt"]);
  });

  it("marks one notification read by writing only its readAt", async () => {
    const { store, writes } = fakeStore(notifications);
    await messagingPortsOver(store, "ath1").notifications.markRead("ath1", "n1");
    expect(writes).toHaveLength(1);
    expect(Object.keys(writes[0])).toEqual(["notifications/ath1/n1/readAt"]);
    expect(typeof writes[0]["notifications/ath1/n1/readAt"]).toBe("number");
  });

  it("reads the list for the uid it is given", async () => {
    const { store } = fakeStore(notifications);
    const seen: AppNotification[][] = [];
    const off = messagingPortsOver(store, "someone-else").notifications.subscribe("ath1", (n) => seen.push(n));
    await flush();
    off();
    expect(seen[0]).toHaveLength(2);
  });
});

describe("comments with photos", () => {
  const photo = (id: string): Attachment => ({ id, path: attachmentPath("coach1", id), contentType: "image/jpeg", bytes: 1000, width: 800, height: 600 });

  it("stores the photos as a map by slot, and leaves the text out when there is none", async () => {
    const { store, writes } = fakeStore();
    const comment = await messagingPortsOver(store, "coach1").comments.add({ athleteId: "ath1", logId: "log1", text: "  ", authorDisplayName: "Sam", attachments: [photo("p1"), photo("p2")] });
    const stored = writes[0]["comments/ath1/log1/k1"] as Record<string, unknown>;
    expect(stored).not.toHaveProperty("text");
    expect(Object.keys(stored.attachments as object)).toEqual(["0", "1"]);
    expect(comment).toMatchObject({ text: "", attachments: [photo("p1"), photo("p2")] });
  });

  it("keeps the text beside the photos when there is some", async () => {
    const { store, writes } = fakeStore();
    await messagingPortsOver(store, "coach1").comments.add({ athleteId: "ath1", logId: "log1", text: "Look at the heel.", authorDisplayName: "Sam", attachments: [photo("p1")] });
    expect(writes[0]["comments/ath1/log1/k1"]).toMatchObject({ text: "Look at the heel.", attachments: { "0": photo("p1") } });
  });

  it("refuses a comment with no text and no photo, and one with more than four photos", async () => {
    const { store } = fakeStore();
    const ports = messagingPortsOver(store, "coach1");
    await expect(ports.comments.add({ athleteId: "ath1", logId: "l", text: " ", authorDisplayName: "Sam" })).rejects.toThrow(/photo/);
    await expect(
      ports.comments.add({ athleteId: "ath1", logId: "l", text: "x", authorDisplayName: "Sam", attachments: ["a", "b", "c", "d", "e"].map(photo) }),
    ).rejects.toThrow();
  });

  it("reads a comment that is only photos, and leaves out one with neither", async () => {
    const { store } = fakeStore({
      "comments/ath1/log1/c1": { authorId: "coach1", authorDisplayName: "Sam", createdAt: 10, attachments: { "0": photo("p1") } },
      "comments/ath1/log1/c2": { authorId: "coach1", authorDisplayName: "Sam", createdAt: 20 },
    });
    const seen: LogComment[][] = [];
    const off = messagingPortsOver(store, "ath1").comments.subscribe("ath1", "log1", (c) => seen.push(c));
    await flush();
    off();
    expect(seen[0]).toEqual([{ id: "c1", authorId: "coach1", authorDisplayName: "Sam", text: "", attachments: [photo("p1")], createdAt: 10 }]);
  });
});

