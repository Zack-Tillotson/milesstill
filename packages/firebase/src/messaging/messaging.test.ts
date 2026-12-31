import { describe, expect, it } from "vitest";
import { messagingPortsOver } from "./index";
import type { MessagingStore } from "./store";
import type { AppNotification } from "@milesstill/messaging";

type Write = Record<string, unknown>;

/**
 * A fake of the database operations, keyed by full path. Reads build the nested value from the flat keys, the way the
 * database returns a subtree. Writes are recorded, so tests can check the paths in each update.
 */
function fakeStore(initial: Record<string, unknown> = {}) {
  const values = new Map<string, unknown>(Object.entries(initial));
  const writes: Write[] = [];
  const watchers: { path: string; limit?: number; deliver: (v: unknown) => void }[] = [];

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

  function notify(written: string) {
    for (const w of watchers) {
      const related = written === w.path || written.startsWith(`${w.path}/`) || w.path.startsWith(`${written}/`);
      if (related) queueMicrotask(() => w.deliver(tree(w.path)));
    }
  }

  const store: MessagingStore = {
    newKey: () => "k1",
    read: async (path) => tree(path),
    watch(path, _options, deliver) {
      const entry = { path, deliver };
      watchers.push(entry);
      queueMicrotask(() => deliver(tree(path)));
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

describe("notifications", () => {
  const notifications = {
    "notifications/ath1/n1": { kind: "plan", title: "Your plan was updated", createdAt: 100 },
    "notifications/ath1/n2": { kind: "import", title: "Import", body: "Nice", link: "/app/log/?w=x", createdAt: 300, readAt: 301 },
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
