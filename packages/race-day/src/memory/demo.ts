// Demo data for Storybook and the demo mode. Alex Chen is the owner, with one race three weeks out.
import { addDays, dateKeyOf } from "@milesstill/shared";
import type { CheckIn, Race, RaceComment } from "../model/records";
import { raceDeactivationAt } from "../model/records";
import type { RaceDaySeed } from "./memoryRaceDay";

export const DEMO_ATHLETE_ID = "athlete-alex";
export const DEMO_RACE_LINK = "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa";

// The race is dated from today, so the demo stays "three weeks out".
const today = dateKeyOf(new Date());
const raceDate = addDays(today, 21);
const created = Date.now() - 30 * 24 * 60 * 60 * 1000;
const hour = 60 * 60 * 1000;
const minute = 60 * 1000;

/** The owner's race: a marathon in three weeks, with check-ins and comments. */
export const demoRace: Race = {
  name: "Coastal Marathon",
  date: raceDate,
  notes: "Start at the pace we practiced, not the crowd's. Gels at 30 and 35 km. Walk the water stops if you need to.",
  // No unit: each viewer sees the race in their own setting. The distance and goal pace are in meters and seconds per km.
  goalDistanceMetres: 42_195,
  goalPaceSecondsPerKm: 312,
  linkId: DEMO_RACE_LINK,
  shareFields: { notes: true, checkIns: true },
  commentsEnabled: true,
  active: true,
  deactivatesAt: raceDeactivationAt(raceDate),
  createdAt: created,
  updatedAt: created,
};

const checkIns: CheckIn[] = [
  { id: "ci-1", time: Date.now() - 3 * hour, note: "Through 10 km, on pace", place: "Mile 6", source: "manual" },
  { id: "ci-2", time: Date.now() - 2 * hour, note: "Half way, feeling steady", place: "Half marathon mark", source: "manual" },
  { id: "ci-3", time: Date.now() - 90 * minute, note: "Water stop, walked for 20 seconds", source: "manual" },
  { id: "ci-4", time: Date.now() - 30 * minute, note: "Good energy at 35 km", place: "35 km", source: "manual" },
];

const comments: RaceComment[] = [
  { id: "cm-1", authorName: "Maya", text: "Go Alex. Thinking of you on the start line.", status: "visible", createdAt: Date.now() - 5 * hour },
  { id: "cm-2", authorName: "Dad", text: "Proud of you. Eat something before the gun.", status: "visible", createdAt: Date.now() - 4 * hour },
  { id: "cm-3", authorName: "Priya", text: "Tracking from the couch. Keep it steady.", status: "visible", createdAt: Date.now() - 3 * hour },
  { id: "cm-4", authorName: "Tom", text: "Good luck from the team. We are cheering at the finish.", status: "visible", createdAt: Date.now() - 2 * hour },
  { id: "cm-5", authorName: "Lena", text: "Halfway already. You look great in the photos.", status: "visible", createdAt: Date.now() - 1 * hour },
  { id: "cm-6", authorName: "Promo account", text: "Cheap running shoes at the link below", status: "hidden", createdAt: Date.now() - 20 * minute },
];

/** The owner's demo data: one race, its check-ins and its comments. */
export const demoRaceDay: RaceDaySeed = {
  athleteId: DEMO_ATHLETE_ID,
  race: demoRace,
  checkIns,
  comments,
};
