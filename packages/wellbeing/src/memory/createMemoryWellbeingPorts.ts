// In-memory wellbeing ports for tests, Storybook and the demo mode. The same rules as the database adapter, because both
// build records with the functions in model/. Reads are live: a change reaches every subscriber. Calls resolve on the next tick.
import type { DateKey } from "@milesstill/shared";
import { isDrinkCount } from "../model/drinks";
import { healInjury, reportInjury, updateInjury } from "../model/injury";
import type { Injury, InjuryUpdate } from "../model/records";
import { isWeightKg } from "../model/weight";
import type { WellbeingPorts, Unsubscribe } from "../ports";

export type WellbeingSeed = {
  injuries?: Injury[];
  updates?: InjuryUpdate[];
  /** The drinks logged per day, by date. A day left out counts as 0. */
  drinks?: Record<DateKey, number>;
  /** The weigh-ins, by date, in kilograms. A day left out has none. */
  weights?: Record<DateKey, number>;
};

export type WellbeingMemoryOptions = {
  /** The signed-in athlete. Reports and updates are written as them. */
  athleteId?: string;
  /** "fail" makes every write fail. "never" makes every read stay loading. */
  writes?: "ok" | "fail";
  reads?: "ok" | "fail" | "never";
};

type Listener = () => void;

export function createMemoryWellbeingPorts(seed: WellbeingSeed = {}, options: WellbeingMemoryOptions = {}): WellbeingPorts {
  const athleteId = options.athleteId ?? "athlete-alex";
  let injuries: Injury[] = [...(seed.injuries ?? [])];
  let updates: InjuryUpdate[] = [...(seed.updates ?? [])];
  let drinks = new Map<DateKey, number>(Object.entries(seed.drinks ?? {}));
  let weights = new Map<DateKey, number>(Object.entries(seed.weights ?? {}));
  const listeners = new Set<Listener>();
  let counter = 0;
  const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++counter}`;
  const changed = () => listeners.forEach((listener) => listener());

  /** A live read: the current value on the next tick, then again after each change. */
  function watch<T>(read: () => T, onData: (value: T) => void, onError?: (error: Error) => void): Unsubscribe {
    if (options.reads === "never") return () => undefined;
    let active = true;
    const send = () => {
      if (!active) return;
      if (options.reads === "fail") onError?.(new Error("The injuries could not be loaded."));
      else onData(read());
    };
    listeners.add(send);
    queueMicrotask(send);
    return () => {
      active = false;
      listeners.delete(send);
    };
  }

  const guard = async () => {
    await Promise.resolve();
    if (options.writes === "fail") throw new Error("The change was not saved.");
  };
  const find = (injuryId: string): Injury => {
    const injury = injuries.find((candidate) => candidate.athleteId === athleteId && candidate.id === injuryId);
    if (!injury) throw new Error("That injury was not found.");
    return injury;
  };

  return {
    injuries: {
      subscribe: (id, onInjuries, onError) =>
        watch(() => injuries.filter((injury) => injury.athleteId === id).map((injury) => ({ ...injury })), onInjuries, onError),
      subscribeUpdates: (id, injuryId, onUpdates, onError) =>
        watch(
          () =>
            updates
              .filter((update) => update.injuryId === injuryId && injuries.some((injury) => injury.id === injuryId && injury.athleteId === id))
              .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)),
          onUpdates,
          onError,
        ),
      async report(input) {
        await guard();
        const { injury, update } = reportInjury(input, { injuryId: nextId("injury"), updateId: nextId("update") }, athleteId, Date.now());
        injuries = [...injuries, injury];
        updates = [...updates, update];
        changed();
        return injury;
      },
      async addUpdate(injuryId, input) {
        await guard();
        const { injury, update } = updateInjury(find(injuryId), input, nextId("update"), Date.now());
        injuries = injuries.map((candidate) => (candidate.id === injury.id ? injury : candidate));
        updates = [...updates, update];
        changed();
        return update;
      },
      async markHealed(injuryId, input) {
        await guard();
        const { injury, update } = healInjury(find(injuryId), input, nextId("update"), Date.now());
        injuries = injuries.map((candidate) => (candidate.id === injury.id ? injury : candidate));
        updates = [...updates, update];
        changed();
        return injury;
      },
    },
    drinks: {
      subscribe: (id, from, to, onDrinks, onError) =>
        watch(
          () => new Map([...drinks].filter(([date]) => id === athleteId && date >= from && date <= to)),
          onDrinks,
          onError,
        ),
      async save(date, count) {
        await guard();
        if (count !== null && !isDrinkCount(count)) throw new Error("Enter a whole number from 0 to 50.");
        if (count === null) drinks.delete(date);
        else drinks.set(date, count);
        changed();
      },
    },
    weight: {
      subscribe: (id, from, to, onWeights, onError) =>
        watch(
          () => new Map([...weights].filter(([date]) => id === athleteId && date >= from && date <= to)),
          onWeights,
          onError,
        ),
      async save(date, kg) {
        await guard();
        if (kg !== null && !isWeightKg(kg)) throw new Error("Enter a weight from 20 to 300 kg.");
        if (kg === null) weights.delete(date);
        else weights.set(date, kg);
        changed();
      },
    },
  };
}
