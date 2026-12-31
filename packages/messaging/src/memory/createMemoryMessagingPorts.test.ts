import { describe, expect, it } from "vitest";
import { createMemoryMessagingPorts } from "./createMemoryMessagingPorts";
import { buildDemoMessaging, demoIds, at } from "./demo";

const athlete = demoIds.athlete;

/** The first value a live subscription delivers. */
function firstValue<T>(subscribe: (onValue: (value: T) => void, onError: (error: Error) => void) => () => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const unsubscribe = subscribe(
      (value) => {
        unsubscribe();
        resolve(value);
      },
      (error) => reject(error),
    );
  });
}

describe("demo data", () => {
  it("has the owner's notifications, and the owner is the signed-in user", () => {
    const demo = buildDemoMessaging(new Date(2026, 11, 20, 12, 0));
    expect(demo.currentUserId).toBe(athlete);
    expect(demo.notifications[athlete].length).toBeGreaterThan(0);
  });
});

describe("notification port", () => {
  it("lists newest first and marks one read", async () => {
    const ports = createMemoryMessagingPorts({
      notifications: {
        [athlete]: [
          { id: "u1", kind: "import", title: "Unread", createdAt: at(1, 8, 0) },
          { id: "r1", kind: "import", title: "Read", createdAt: at(2, 8, 0), readAt: at(2, 9, 0) },
        ],
      },
    });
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
    const ports = createMemoryMessagingPorts({
      notifications: {
        [athlete]: [
          { id: "u1", kind: "import", title: "Unread", createdAt: at(1, 8, 0) },
          { id: "r1", kind: "import", title: "Read", createdAt: at(2, 8, 0), readAt: at(2, 9, 0) },
        ],
      },
    });
    const before = await firstValue<{ id: string; readAt?: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    const unread = before.find((n) => n.id === "u1")!;
    const read = before.find((n) => n.id === "r1")!;
    await ports.notifications.dismiss(athlete, [unread, read]);

    const after = await firstValue<{ id: string; readAt?: number; dismissedAt?: number }[]>((onValue, onError) =>
      ports.notifications.subscribe(athlete, onValue, onError),
    );
    expect(after).toHaveLength(before.length);
    expect(after.find((n) => n.id === unread.id)).toMatchObject({ readAt: expect.any(Number), dismissedAt: expect.any(Number) });
    expect(after.find((n) => n.id === read.id)?.readAt).toBe(read.readAt);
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
