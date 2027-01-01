// The wellbeing ports over the Realtime Database (D-116). Injuries and their history are written by the athlete, directly,
// under the rules: an injury and its first entry in one update, and each later entry with the injury's new severity. Drinks
// are one count per day, and weight is one weigh-in a day in kilograms, both written by the athlete. The records are built by the pure functions in @milesstill/wellbeing/model,
// the same ones the memory ports use.
import {
  healInjury,
  isDrinkCount,
  isWeightKg,
  reportInjury,
  updateInjury,
  type DrinksPort,
  type InjuryPort,
  type WeightPort,
  type WellbeingPorts,
} from "@milesstill/wellbeing";
import type { DataDeps } from "../data";
import { drinkPath, drinksPath, injuriesPath, injuryPath, injuryUpdatePath, injuryUpdatesPath, weightPath, weightsPath } from "../paths";
import { drinkRecord, injuryRecord, toDrinks, toInjuries, toInjury, toUpdates, toWeights, updateRecord, weightRecord } from "./mapping";
import { databaseStore, type WellbeingStore } from "./store";

/** The wellbeing ports over a store, for the signed-in athlete `uid`. The app uses createWellbeingPorts; tests use this. */
export function wellbeingPortsOver(store: WellbeingStore, uid: string, now: () => number = Date.now): WellbeingPorts {
  async function openInjury(injuryId: string) {
    const injury = toInjury(uid, injuryId, await store.read(injuryPath(uid, injuryId)));
    if (!injury) throw new Error("That injury was not found.");
    return injury;
  }

  const drinks: DrinksPort = {
    subscribe(athleteId, from, to, onDrinks, onError) {
      return store.watchRange(drinksPath(athleteId), from, to, (value) => onDrinks(toDrinks(value)), onError ?? (() => undefined));
    },

    async save(date, count) {
      if (count !== null && !isDrinkCount(count)) throw new Error("Enter a whole number from 0 to 50.");
      await store.write({ [drinkPath(uid, date)]: count === null ? null : drinkRecord(count, now()) });
    },
  };

  const weight: WeightPort = {
    subscribe(athleteId, from, to, onWeights, onError) {
      return store.watchRange(weightsPath(athleteId), from, to, (value) => onWeights(toWeights(value)), onError ?? (() => undefined));
    },

    async save(date, kg) {
      if (kg !== null && !isWeightKg(kg)) throw new Error("Enter a weight from 20 to 300 kg.");
      await store.write({ [weightPath(uid, date)]: kg === null ? null : weightRecord(kg, now()) });
    },
  };

  const injuries: InjuryPort = {
    subscribe(athleteId, onInjuries, onError) {
      return store.watch(injuriesPath(athleteId), (value) => onInjuries(toInjuries(athleteId, value)), onError ?? (() => undefined));
    },

    subscribeUpdates(athleteId, injuryId, onUpdates, onError) {
      return store.watch(injuryUpdatesPath(athleteId, injuryId), (value) => onUpdates(toUpdates(injuryId, value)), onError ?? (() => undefined));
    },

    async report(input) {
      const injuryId = store.newKey(injuriesPath(uid));
      const updateId = store.newKey(injuryUpdatesPath(uid, injuryId));
      const { injury, update } = reportInjury(input, { injuryId, updateId }, uid, now());
      await store.write({
        [injuryPath(uid, injuryId)]: injuryRecord(injury),
        [injuryUpdatePath(uid, injuryId, updateId)]: updateRecord(update),
      });
      return injury;
    },

    async addUpdate(injuryId, input) {
      const updateId = store.newKey(injuryUpdatesPath(uid, injuryId));
      const { injury, update } = updateInjury(await openInjury(injuryId), input, updateId, now());
      // Only what changed is written, so the rules can see a severity moving and an entry added, and nothing else.
      await store.write({
        [`${injuryPath(uid, injuryId)}/severity`]: injury.severity,
        [`${injuryPath(uid, injuryId)}/trend`]: injury.trend,
        [`${injuryPath(uid, injuryId)}/updatedAt`]: injury.updatedAt,
        [injuryUpdatePath(uid, injuryId, updateId)]: updateRecord(update),
      });
      return update;
    },

    async markHealed(injuryId, input) {
      const updateId = store.newKey(injuryUpdatesPath(uid, injuryId));
      const { injury, update } = healInjury(await openInjury(injuryId), input, updateId, now());
      await store.write({
        [`${injuryPath(uid, injuryId)}/status`]: injury.status,
        [`${injuryPath(uid, injuryId)}/healedAt`]: injury.healedAt,
        [`${injuryPath(uid, injuryId)}/updatedAt`]: injury.updatedAt,
        [injuryUpdatePath(uid, injuryId, updateId)]: updateRecord(update),
      });
      return injury;
    },
  };
  return { injuries, drinks, weight };
}

/** The wellbeing ports for the signed-in athlete. Mounted by apps/web (DataProviders). */
export function createWellbeingPorts(deps: DataDeps): WellbeingPorts {
  return wellbeingPortsOver(databaseStore(deps.db), deps.uid);
}
