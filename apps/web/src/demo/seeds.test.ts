// The demo data is spread over several packages. These tests check that the ids agree, so a page for one role never
// shows another domain's data for a person who does not exist there.
import { describe, expect, it } from "vitest";
import { demoCoaching } from "@milesstill/coaching";
import { demoIdentity } from "@milesstill/identity";
import { demoRaceDay } from "@milesstill/race-day";
import { DEMO_IDS, DEMO_ROLES } from "./accounts";
import { demoSeeds } from "./buildDemoPorts";

const coachId = DEMO_IDS.coach;
const roster = (demoCoaching.clients?.[coachId] ?? []).map((c) => c.athleteId);
const identityIds = new Set(demoIdentity.users.map((u) => u.uid));
const seeds = demoSeeds("admin", new Date(2026, 11, 19, 10, 0));

describe("demo ids", () => {
  it("are the ids the packages use", () => {
    expect(DEMO_IDS).toEqual({ coach: "coach-sam", athlete: "athlete-alex", secondAthlete: "athlete-jo" });
  });
});

describe("demo seeds agree across packages", () => {
  it("roster: the coach's athletes are Alex and Jo, and the coach is Sam", () => {
    expect(roster.sort()).toEqual([DEMO_IDS.athlete, DEMO_IDS.secondAthlete].sort());
    expect(demoCoaching.coach).toEqual({ coachId, displayName: "Sam Rivera" });
    expect(demoCoaching.profiles?.every((p) => p.coachId === coachId)).toBe(true);
    expect(demoCoaching.invitations?.every((i) => i.coachId === coachId)).toBe(true);
  });

  it("every identity user exists for each roster athlete, and the coach is a coach", () => {
    for (const athleteId of roster) expect(identityIds.has(athleteId), athleteId).toBe(true);
    const sam = demoIdentity.users.find((u) => u.uid === coachId);
    expect(sam?.roles).toContain("coach");
    expect(demoIdentity.users.find((u) => u.uid === DEMO_IDS.athlete)?.roles).toEqual(["athlete"]);
  });

  it("the signed-in identity of every demo role exists in the identity seed", () => {
    for (const role of DEMO_ROLES) {
      const uid = demoSeeds(role).identity.currentUid;
      expect(identityIds.has(uid), role).toBe(true);
    }
  });

  it("every athlete in the training seed is on the coach's roster", () => {
    const athletes = new Set<string>([
      ...seeds.training.plans.map((p) => p.athleteId),
      ...seeds.training.workouts.map((w) => w.athleteId),
      ...seeds.training.logs.map((l) => l.athleteId),
      ...seeds.training.drafts.map((d) => d.plan.athleteId),
    ]);
    for (const athleteId of athletes) expect(roster, athleteId).toContain(athleteId);
  });

  it("training drafts and the coach id belong to Sam", () => {
    expect(seeds.training.coachId).toBe(coachId);
    expect(seeds.training.drafts.every((d) => d.plan.coachId === coachId)).toBe(true);
    expect(seeds.training.plans.every((p) => p.coachId === coachId)).toBe(true);
  });

  it("every injury is on the coach's roster, and every entry in an injury's history is for an injury that exists", () => {
    const { injuries, updates } = seeds.wellbeing;
    for (const injury of injuries) expect(roster, injury.id).toContain(injury.athleteId);
    const ids = new Set(injuries.map((injury) => injury.id));
    for (const update of updates) expect(ids.has(update.injuryId), update.id).toBe(true);
    // Every injury has a first entry, and a healed one has a last entry that says so.
    for (const injury of injuries) {
      const history = updates.filter((update) => update.injuryId === injury.id);
      expect(history.some((update) => update.kind === "reported"), injury.id).toBe(true);
      expect(history.some((update) => update.kind === "healed"), injury.id).toBe(injury.status === "healed");
    }
  });

  it("the photos in the demo notes and injuries are under their author's own folder", () => {
    const photos = [
      ...seeds.training.notes.flatMap((note) => note.notes.attachments ?? []),
      ...seeds.wellbeing.updates.flatMap((update) => update.attachments),
    ];
    expect(photos.length).toBeGreaterThan(0);
    for (const photo of photos) expect(photo.path.startsWith(`photos/${DEMO_IDS.athlete}/`), photo.path).toBe(true);
  });

  it("every log belongs to Alex, the athlete with the runs", () => {
    for (const log of seeds.training.logs) expect(log.athleteId, log.id).toBe(DEMO_IDS.athlete);
  });

  it("messaging conversations are kept for athletes on the roster, with Sam as coach", () => {
    const { conversations, coaches } = seeds.messaging;
    for (const athleteId of Object.keys(conversations)) expect(roster).toContain(athleteId);
    for (const [athleteId, coach] of Object.entries(coaches)) {
      expect(roster, athleteId).toContain(athleteId);
      expect(coach).toBe(coachId);
    }
    expect(Object.keys(coaches).sort()).toEqual([DEMO_IDS.athlete, DEMO_IDS.secondAthlete].sort());
  });

  it("every message's sender is one of the two people in that conversation", () => {
    for (const [athleteId, messages] of Object.entries(seeds.messaging.conversations)) {
      for (const message of messages) expect([athleteId, coachId], message.id).toContain(message.senderId);
    }
  });

  it("comments sit on a run that exists in the training logs, of the same athlete", () => {
    const logIds = new Set(seeds.training.logs.map((l) => `${l.athleteId}/${l.id}`));
    const keys = Object.keys(seeds.messaging.comments);
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) expect(logIds.has(key), key).toBe(true);
  });

  it("notifications go to people in identity, and their links point at pages that exist", () => {
    for (const uid of Object.keys(seeds.messaging.notifications)) expect(identityIds.has(uid), uid).toBe(true);
    const links = Object.values(seeds.messaging.notifications).flat().map((n) => n.link).filter((l): l is string => Boolean(l));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.startsWith("/app/"), link).toBe(true);
  });

  it("the signed-in messaging user is the demo role's user", () => {
    expect(demoSeeds("athlete").messaging.currentUserId).toBe(DEMO_IDS.athlete);
    expect(demoSeeds("coach").messaging.currentUserId).toBe(DEMO_IDS.coach);
  });

  it("Garmin and Race Day seeds belong to Alex, who is on the roster", () => {
    expect(seeds.garmin.athleteId).toBe(DEMO_IDS.athlete);
    expect(roster).toContain(DEMO_IDS.athlete);
    expect(demoRaceDay.athleteId).toBe(DEMO_IDS.athlete);
    for (const event of demoRaceDay.events ?? []) expect(event.athleteId).toBe(DEMO_IDS.athlete);
  });

  it("Sam's roles in the identity seed follow the demo role", () => {
    expect(demoSeeds("coach").identity.users.find((u) => u.uid === coachId)?.roles).toEqual(["coach"]);
    expect(demoSeeds("admin").identity.users.find((u) => u.uid === coachId)?.roles).toEqual(["coach", "admin"]);
  });
});
