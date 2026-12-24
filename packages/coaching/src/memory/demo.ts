// Demo data for the app's demo mode and Storybook. Sam Rivera coaches Alex Chen and Jo Park.
// Times are set relative to module load, so the open invitation is open and the old one expired whenever the demo runs.
import type { ClientSummary, CoachProfile, Invitation } from "../model/records";
import type { CoachingSeed } from "./index";
import { dateKeyOf } from "@milesstill/shared";

export const demoIds = {
  coachId: "coach-sam",
  coachName: "Sam Rivera",
  athleteAlexId: "athlete-alex",
  athleteJoId: "athlete-jo",
  openInvitationId: "7f3c2a10-0000-4000-8000-000000000001",
  expiredInvitationId: "7f3c2a10-0000-4000-8000-000000000002",
};

const demoNow = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

const profile: CoachProfile = {
  coachId: demoIds.coachId,
  displayName: demoIds.coachName,
  bio: "I coach marathon and ultramarathon runners, mostly people who are returning after an injury or training around a full working week.",
  photoURL: "https://example.test/coaches/sam-rivera.jpg",
  qualifications: ["RRCA Coach Level 2", "Sports massage (basic)"],
  offerings: [
    { id: "plan-monthly", name: "Monthly plan", description: "A written plan each week, with a check-in every Sunday.", priceText: "$120 a month" },
    { id: "plan-race", name: "Race plan", description: "A plan built back from your race date, with a review at each block.", priceText: "$250 for one race" },
  ],
  updatedAt: demoNow - 3 * day,
};

const clients: ClientSummary[] = [
  {
    athleteId: demoIds.athleteAlexId,
    displayName: "Alex Chen",
    lastLogDate: dateKeyOf(new Date(demoNow - day)),
    missedRuns7d: 1,
    plannedRuns7d: 5,
    completedRuns7d: 3,
    unreadMessages: 2,
    unreadComments: 0,
    // The calf in the wellbeing demo: open, and being managed, so it is shown but does not raise a flag.
    openInjuries: 1,
    worstInjury: "managing",
    // Strength is shown beside the runs and never raises the flag (D-123): two of three sessions done this week.
    strengthSessions7d: 2,
    strengthPlanned7d: 3,
    updatedAt: demoNow,
  },
  {
    athleteId: demoIds.athleteJoId,
    displayName: "Jo Park",
    lastLogDate: dateKeyOf(new Date(demoNow - 2 * day)),
    missedRuns7d: 0,
    plannedRuns7d: 4,
    completedRuns7d: 4,
    unreadMessages: 0,
    unreadComments: 0,
    updatedAt: demoNow,
  },
];

const invitations: Invitation[] = [
  {
    id: demoIds.openInvitationId,
    coachId: demoIds.coachId,
    coachDisplayName: demoIds.coachName,
    athleteLabel: "Riley Morgan",
    status: "pending",
    createdAt: demoNow - 2 * hour,
    expiresAt: demoNow - 2 * hour + day,
  },
  {
    id: demoIds.expiredInvitationId,
    coachId: demoIds.coachId,
    coachDisplayName: demoIds.coachName,
    athleteLabel: "Casey Lin",
    status: "pending",
    createdAt: demoNow - 3 * day,
    expiresAt: demoNow - 3 * day + day,
  },
];

export const demoCoaching: CoachingSeed = {
  coach: { coachId: demoIds.coachId, displayName: demoIds.coachName },
  invitations,
  clients: { [demoIds.coachId]: clients },
  profiles: [profile],
};
