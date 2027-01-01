// Demo injuries for Storybook and the app's demo mode. Alex Chen has a calf that went from noticed to needing attention and
// is now getting better, and a knee that healed. Jo Park has none. Times are built from "now", so the demo is never stale.
import { sampleAttachments } from "@milesstill/media";
import { addDays, dateKeyOf } from "@milesstill/shared";
import type { Injury, InjuryUpdate } from "../model/records";
import type { WellbeingSeed } from "./createMemoryWellbeingPorts";

export const demoIds = { athlete: "athlete-alex", secondAthlete: "athlete-jo", calf: "injury-calf", knee: "injury-knee" } as const;

const DAY = 24 * 60 * 60 * 1000;

export function buildDemoWellbeing(now: Date = new Date()): Required<WellbeingSeed> {
  const at = (daysAgo: number) => now.getTime() - daysAgo * DAY;
  const today = dateKeyOf(now);

  const calf: Injury = {
    id: demoIds.calf,
    athleteId: demoIds.athlete,
    title: "Left calf",
    severity: "managing",
    status: "open",
    startedOn: addDays(today, -6),
    trend: "better",
    createdAt: at(6),
    updatedAt: at(1),
  };
  const knee: Injury = {
    id: demoIds.knee,
    athleteId: demoIds.athlete,
    title: "Right knee",
    severity: "noticed",
    status: "healed",
    startedOn: addDays(today, -60),
    createdAt: at(60),
    updatedAt: at(40),
    healedAt: at(40),
  };

  const updates: InjuryUpdate[] = [
    { id: "u-calf-1", injuryId: calf.id, kind: "reported", severity: "noticed", note: "Tight from the first kilometer. Eased off at 6 km.", attachments: [], createdAt: at(6) },
    { id: "u-calf-2", injuryId: calf.id, kind: "update", severity: "needs-attention", note: "Worse after Thursday's tempo. It hurts to push off.", attachments: sampleAttachments(2, demoIds.athlete), createdAt: at(4) },
    { id: "u-calf-3", injuryId: calf.id, kind: "update", severity: "managing", note: "Rested two days and rolled it. Walking is fine, running is not yet.", attachments: [], createdAt: at(1) },
    { id: "u-knee-1", injuryId: knee.id, kind: "reported", severity: "noticed", note: "A twinge on downhills.", attachments: [], createdAt: at(60) },
    { id: "u-knee-2", injuryId: knee.id, kind: "healed", severity: "noticed", note: "Gone for a fortnight.", attachments: [], createdAt: at(40) },
  ];
  return { injuries: [calf, knee], updates, drinks: buildDemoDrinks(today), weights: buildDemoWeights(today) };
}

/** Twelve weeks of weigh-ins, drifting down from about 78 kg, most days recorded with some left out. Not every day has one. */
function buildDemoWeights(today: string): Record<string, number> {
  const weights: Record<string, number> = {};
  for (let daysAgo = 0; daysAgo < 84; daysAgo += 1) {
    if (daysAgo % 3 === 2) continue;
    const drift = ((83 - daysAgo) / 83) * 1.6;
    const wobble = (daysAgo % 5) * 0.2 - 0.4;
    weights[addDays(today, -daysAgo)] = Math.round((78.4 - drift + wobble) * 10) / 10;
  }
  return weights;
}

/** The last twelve weeks of drinks: most days logged, some left out, some with none, and the end of the week heavier. */
function buildDemoDrinks(today: string): Record<string, number> {
  const drinks: Record<string, number> = {};
  for (let daysAgo = 0; daysAgo < 84; daysAgo += 1) {
    if (daysAgo % 4 === 3) continue;
    const slot = daysAgo % 7;
    drinks[addDays(today, -daysAgo)] = slot === 1 || slot === 2 ? 0 : slot >= 5 ? 4 : 2;
  }
  return drinks;
}

/** The demo seed for the day the module loads. */
export const demoWellbeing = /* @__PURE__ */ buildDemoWellbeing();
