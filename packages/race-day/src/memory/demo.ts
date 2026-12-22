// Demo data for Storybook and the demo mode. Alex Chen is the athlete (the owner's test account).
import { addDays, dateKeyOf } from "@milesstill/shared";
import type { CheckIn, RaceComment, RaceEvent } from "../model/records";
import { raceDeactivationAt } from "../model/records";
import type { RaceDaySeed } from "./memoryRaceDay";

export const DEMO_ATHLETE_ID = "athlete-alex";
export const DEMO_MARATHON_ID = "event-marathon";
export const DEMO_ENDED_ID = "event-ended";
export const DEMO_MARATHON_LINK = "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa";
export const DEMO_ENDED_LINK = "0b7d4e2a-2222-4444-8888-bbbbbbbbbbbb";

// Dates are relative to today, so the demo stays "three weeks out" and the ended race stays ended.
const today = dateKeyOf(new Date());
const marathonDate = addDays(today, 21);
const endedDate = addDays(today, -60);
const created = Date.now() - 30 * 24 * 60 * 60 * 1000;
const hour = 60 * 60 * 1000;
const minute = 60 * 1000;

const marathon: RaceEvent = {
  id: DEMO_MARATHON_ID,
  athleteId: DEMO_ATHLETE_ID,
  name: "Coastal Marathon",
  date: marathonDate,
  coachNotes: "Start at the pace we practised, not the crowd's. Gels at 30 and 35 km. Walk the water stops if you need to.",
  // No unit: each viewer sees the race in their own setting. The distance and goal pace are in metres and seconds per km.
  goalDistanceMetres: 42_195,
  goalPaceSecondsPerKm: 312,
  linkId: DEMO_MARATHON_LINK,
  shareFields: { notes: true, checkIns: true },
  commentsEnabled: true,
  active: true,
  deactivatesAt: raceDeactivationAt(marathonDate),
  createdAt: created,
};

const ended: RaceEvent = {
  id: DEMO_ENDED_ID,
  athleteId: DEMO_ATHLETE_ID,
  name: "Ridge Trail Ultra",
  date: endedDate,
  // A race with its own unit: it reads in kilometres for everyone, whatever their own setting.
  units: "km",
  goalDistanceMetres: 50_000,
  linkId: DEMO_ENDED_LINK,
  shareFields: { notes: false, checkIns: false },
  commentsEnabled: true,
  active: true,
  deactivatesAt: raceDeactivationAt(endedDate),
  createdAt: created - 30 * 24 * hour,
};

const checkIns: CheckIn[] = [
  { id: "ci-1", time: Date.now() - 3 * hour, note: "Through 10 km, on pace", place: "Mile 6", source: "manual" },
  { id: "ci-2", time: Date.now() - 2 * hour, note: "Half way, feeling steady", place: "Half marathon mark", source: "manual" },
  { id: "ci-3", time: Date.now() - 90 * minute, note: "Water stop, walked for 20 seconds", source: "manual" },
  { id: "ci-4", time: Date.now() - 30 * minute, note: "Good energy at 35 km", place: "35 km", source: "manual" },
];

const marathonComments: RaceComment[] = [
  { id: "cm-1", eventId: DEMO_MARATHON_ID, authorName: "Maya", text: "Go Alex. Thinking of you on the start line.", status: "visible", createdAt: Date.now() - 5 * hour },
  { id: "cm-2", eventId: DEMO_MARATHON_ID, authorName: "Dad", text: "Proud of you. Eat something before the gun.", status: "visible", createdAt: Date.now() - 4 * hour },
  { id: "cm-3", eventId: DEMO_MARATHON_ID, authorName: "Priya", text: "Tracking from the couch. Keep it steady.", status: "visible", createdAt: Date.now() - 3 * hour },
  { id: "cm-4", eventId: DEMO_MARATHON_ID, authorName: "Tom", text: "Good luck from the team. We are cheering at the finish.", status: "visible", createdAt: Date.now() - 2 * hour },
  { id: "cm-5", eventId: DEMO_MARATHON_ID, authorName: "Lena", text: "Halfway already. You look great in the photos.", status: "visible", createdAt: Date.now() - 1 * hour },
  { id: "cm-6", eventId: DEMO_MARATHON_ID, authorName: "Promo account", text: "Cheap running shoes at the link below", status: "hidden", createdAt: Date.now() - 20 * minute },
];

const endedComments: RaceComment[] = [
  { id: "ce-1", eventId: DEMO_ENDED_ID, authorName: "Sam", text: "Brilliant effort on the climb.", status: "visible", createdAt: created },
  { id: "ce-2", eventId: DEMO_ENDED_ID, authorName: "Jo", text: "Hope the legs are recovering.", status: "visible", createdAt: created + hour },
];

/** The demo account's two races, for stories that change one of them. */
export const demoEvents: RaceEvent[] = [marathon, ended];

/** The demo account's races: one marathon in three weeks (active, with check-ins and comments), and one that has ended. */
export const demoRaceDay: RaceDaySeed = {
  athleteId: DEMO_ATHLETE_ID,
  events: demoEvents,
  checkIns: { [DEMO_MARATHON_ID]: checkIns },
  comments: { [DEMO_MARATHON_ID]: marathonComments, [DEMO_ENDED_ID]: endedComments },
};
