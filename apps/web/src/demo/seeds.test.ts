// The demo data is spread over several packages. These tests check that the ids agree, so a page for one role never
// shows another domain's data for a person who does not exist there.
import { describe, expect, it } from "vitest";
import { demoIdentity } from "@milesstill/identity";
import { demoRaceDay } from "@milesstill/race-day";
import { DEMO_IDS, DEMO_ROLES } from "./accounts";
import { demoSeeds } from "./buildDemoPorts";

const identityIds = new Set(demoIdentity.users.map((u) => u.uid));
const seeds = demoSeeds("owner", new Date(2026, 11, 19, 10, 0));
const athletes = [DEMO_IDS.athlete];

describe("demo ids", () => {
  it("are the ids the packages use", () => {
    expect(DEMO_IDS).toEqual({ athlete: "athlete-alex" });
  });
});

describe("demo seeds agree across packages", () => {
  it("the signed-in identity of every demo role exists in the identity seed", () => {
    for (const role of DEMO_ROLES) {
      const uid = demoSeeds(role).identity.currentUid;
      expect(identityIds.has(uid), role).toBe(true);
    }
  });

  it("the training seed is the owner's: one plan, and every workout and run is theirs", () => {
    expect(seeds.training.owner).toBe(DEMO_IDS.athlete);
    const seen = new Set<string>([...seeds.training.workouts.map((w) => w.athleteId), ...seeds.training.logs.map((l) => l.athleteId)]);
    for (const athleteId of seen) expect(athletes, athleteId).toContain(athleteId);
  });

  it("every injury belongs to a demo athlete, and every entry in an injury's history is for an injury that exists", () => {
    const { injuries, updates } = seeds.wellbeing;
    for (const injury of injuries) expect(athletes, injury.id).toContain(injury.athleteId);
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

  it("notifications go to people in identity, and their links point at pages that exist", () => {
    for (const uid of Object.keys(seeds.messaging.notifications)) expect(identityIds.has(uid), uid).toBe(true);
    const links = Object.values(seeds.messaging.notifications).flat().map((n) => n.link).filter((l): l is string => Boolean(l));
    for (const link of links) expect(link.startsWith("/app/"), link).toBe(true);
  });

  it("the signed-in messaging user is the demo role's user", () => {
    expect(demoSeeds("owner").messaging.currentUserId).toBe(DEMO_IDS.athlete);
  });

  it("Garmin and Race Day seeds belong to Alex, and Alex has one race", () => {
    expect(seeds.garmin.athleteId).toBe(DEMO_IDS.athlete);
    expect(demoRaceDay.athleteId).toBe(DEMO_IDS.athlete);
    expect(demoRaceDay.race?.name).toBeTruthy();
  });

  it("the demo race is the day the demo plan ends (ADR-027)", () => {
    expect(seeds.raceDay.race?.date).toBe(seeds.training.plan?.endDate);
  });
});
