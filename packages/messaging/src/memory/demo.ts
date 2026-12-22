// Sample messaging data for stories, tests, and the app's demo mode. The coach is Sam Rivera and the athlete Alex Chen.
// The ids match the other domains' demo data (coach-sam, athlete-alex). The app's demo mode passes a real run's
// log id to buildDemoMessaging, so its comments sit on a run that exists in the training demo.
import { sampleAttachments } from "@milesstill/media";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import type { AppNotification, LogComment, Message } from "../model/records";

export const demoIds = {
  coach: "coach-sam",
  athlete: "athlete-alex",
  logId: "demo-log-long-run",
} as const;

/** The run the demo comments sit on. `date` is the log's date, the first half of its `?l=` reference. */
export type DemoLog = { id: string; date: DateKey };

export const demoNames = {
  coach: "Sam Rivera",
  athlete: "Alex Chen",
} as const;

export type MemoryBehaviour = {
  /** "error" makes live reads fail; "pending" leaves them loading. */
  reads?: "ok" | "error" | "pending";
  /** "fail" rejects sends and comments; "pending" never settles, so the view shows sending. */
  writes?: "ok" | "fail" | "pending";
};

export type MessagingSeed = {
  /** The signed-in user. Sends and comments are written as this user. */
  currentUserId: string;
  /** athleteId to coachId. An athlete with no entry has no coach. */
  coaches: Record<string, string>;
  /** athleteId to messages, oldest first. */
  conversations: Record<string, Message[]>;
  /** `${athleteId}/${logId}` to comments, oldest first. */
  comments: Record<string, LogComment[]>;
  /** uid to notifications. */
  notifications: Record<string, AppNotification[]>;
  behaviour?: MemoryBehaviour;
};

/** A local time, so the demo reads the same whatever the day: `daysAgo` days before today at hh:mm. */
export function at(daysAgo: number, hour: number, minute: number, now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute).getTime();
}

/** The demo conversation: about a dozen messages over three days. The athlete is Alex Chen, the coach Sam Rivera. */
export function demoMessages(now = new Date()): Message[] {
  const line = (id: string, senderId: string, text: string, daysAgo: number, hour: number, minute: number): Message => ({
    id,
    senderId,
    text,
    sentAt: at(daysAgo, hour, minute, now),
  });
  const { coach, athlete } = demoIds;
  return [
    line("m01", coach, "Welcome aboard. Your first week is in the calendar. Start easy and tell me how the legs feel.", 2, 18, 4),
    line("m02", athlete, "Thanks. Monday's easy run felt fine. Heart rate stayed low.", 2, 20, 35),
    line("m03", coach, "Good. Keep it that way for the first month.", 2, 20, 52),
    line("m04", athlete, "Quick question: should I run Wednesday's intervals on the track or the road?", 1, 7, 15),
    line("m05", coach, "Road is fine. Aim for the effort, not the pace, in the first two reps.", 1, 7, 40),
    line("m06", athlete, "Done. Felt controlled. Last rep was harder than I expected.", 1, 19, 2),
    line("m07", coach, "That is useful. We will keep the last rep as the check for next week.", 1, 19, 30),
    line("m08", athlete, "Long run on Saturday is 16 km. Is it still okay to walk the hills?", 1, 21, 10),
    line("m09", coach, "Yes. Walk the steep ones and run the rest. Note it in the log.", 1, 21, 26),
    line("m10", athlete, "Will do. Logged the easy run and the intervals.", 0, 8, 5),
    line("m11", coach, "Good. I left a comment on the long run log for Saturday.", 0, 8, 22),
    line("m12", athlete, "Seen it. Thanks, I will keep the pace down on the first hill.", 0, 8, 41),
  ];
}

export function demoComments(now = new Date()): LogComment[] {
  return [
    {
      id: "c01",
      authorId: demoIds.coach,
      authorDisplayName: demoNames.coach,
      text: "Good pace on the second half. Keep the first 5 km this relaxed next time.",
      createdAt: at(0, 9, 10, now),
    },
    {
      id: "c02",
      authorId: demoIds.athlete,
      authorDisplayName: demoNames.athlete,
      text: "Heat was building after 12 km. I took water at every station.",
      // A photo of the course, from the athlete's own folder.
      attachments: sampleAttachments(1, demoIds.athlete),
      createdAt: at(0, 9, 25, now),
    },
    {
      id: "c03",
      authorId: demoIds.coach,
      authorDisplayName: demoNames.coach,
      text: "Sensible. Plan the same for the next long run.",
      createdAt: at(0, 9, 40, now),
    },
  ];
}

export function demoNotifications(now = new Date(), log: DemoLog = { id: demoIds.logId, date: dateKeyOf(now) }): AppNotification[] {
  return [
    {
      id: "n01",
      kind: "message",
      title: "Sam Rivera sent you a message",
      body: "Good. I left a comment on the long run log for Saturday.",
      link: "/app/messages/",
      createdAt: at(0, 8, 22, now),
    },
    {
      id: "n02",
      kind: "comment",
      title: "Sam Rivera commented on your run",
      body: "Sensible. Plan the same for the next long run.",
      link: `/app/log/?l=${log.date}_${log.id}`,
      createdAt: at(0, 9, 40, now),
    },
    {
      id: "n03",
      kind: "plan",
      title: "Your plan was updated",
      body: "Wednesday's intervals changed to the road.",
      createdAt: at(1, 7, 40, now),
      readAt: at(1, 8, 0, now),
    },
  ];
}

/** The demo seed: Alex Chen's conversation with Sam Rivera, comments on one run, and three notifications. */
/** The demo data, built at load time. Use it as the seed of createMemoryMessagingPorts(). */
// The annotation lets a production bundle drop this demo data when nothing uses it (the app never does).
export const demoMessaging: MessagingSeed = /* @__PURE__ */ buildDemoMessaging();

export function buildDemoMessaging(now = new Date(), log: DemoLog = { id: demoIds.logId, date: dateKeyOf(now) }): MessagingSeed {
  const { coach, athlete } = demoIds;
  return {
    currentUserId: athlete,
    coaches: { [athlete]: coach },
    conversations: { [athlete]: demoMessages(now) },
    comments: { [`${athlete}/${log.id}`]: demoComments(now) },
    notifications: { [athlete]: demoNotifications(now, log) },
    behaviour: { reads: "ok", writes: "ok" },
  };
}
