// Sample messaging data for stories, tests, and the app's demo mode: the owner's notifications. The owner is Alex Chen.
// The id matches the other domains' demo data (athlete-alex).
import type { AppNotification } from "../model/records";

export const demoIds = {
  athlete: "athlete-alex",
} as const;

export type MemoryBehaviour = {
  /** "error" makes live reads fail; "pending" leaves them loading. */
  reads?: "ok" | "error" | "pending";
  /** "fail" rejects writes; "pending" never settles, so the view shows saving. */
  writes?: "ok" | "fail" | "pending";
};

export type MessagingSeed = {
  /** The signed-in user. Notification changes are written for this user. */
  currentUserId: string;
  /** uid to notifications. */
  notifications: Record<string, AppNotification[]>;
  behavior?: MemoryBehaviour;
};

/** A local time, so the demo reads the same whatever the day: `daysAgo` days before today at hh:mm. */
export function at(daysAgo: number, hour: number, minute: number, now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute).getTime();
}

export function demoNotifications(now = new Date()): AppNotification[] {
  return [
    {
      id: "n03",
      kind: "import",
      title: "Two runs were imported from Garmin",
      body: "Open your week view to check them.",
      createdAt: at(1, 7, 40, now),
      readAt: at(1, 8, 0, now),
    },
  ];
}

/** The demo data, built at load time. Use it as the seed of createMemoryMessagingPorts(). */
// The annotation lets a production bundle drop this demo data when nothing uses it (the app never does).
export const demoMessaging: MessagingSeed = /* @__PURE__ */ buildDemoMessaging();

export function buildDemoMessaging(now = new Date()): MessagingSeed {
  const { athlete } = demoIds;
  return {
    currentUserId: athlete,
    notifications: { [athlete]: demoNotifications(now) },
    behavior: { reads: "ok", writes: "ok" },
  };
}
