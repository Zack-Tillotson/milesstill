// What the wellbeing views need. packages/firebase implements these with the database; memory/ implements them in memory for
// tests and Storybook. Writes are direct database writes under the rules, so there are no callables. The signed-in user is
// the athlete who reports and updates: the implementation knows who they are, so a view cannot write for someone else.
import type { HealInput, ReportInput, UpdateInput } from "./model/injury";
import type { Injury, InjuryUpdate } from "./model/records";

export type Unsubscribe = () => void;

export interface InjuryPort {
  /** An athlete's injuries, open and healed, updated live. The athlete reads their own, and their coach reads them. */
  subscribe(athleteId: string, onInjuries: (injuries: Injury[]) => void, onError?: (error: Error) => void): Unsubscribe;
  /** One injury's history, oldest first, updated live. */
  subscribeUpdates(athleteId: string, injuryId: string, onUpdates: (updates: InjuryUpdate[]) => void, onError?: (error: Error) => void): Unsubscribe;
  /** Reports a new injury as the signed-in athlete, with its first update, in one write. */
  report(input: ReportInput): Promise<Injury>;
  /** Adds an update to one of the athlete's open injuries, and moves the injury's severity to match. */
  addUpdate(injuryId: string, input: UpdateInput): Promise<InjuryUpdate>;
  /** Marks an open injury healed, with a last entry in its history. */
  markHealed(injuryId: string, input: HealInput): Promise<Injury>;
}

export type WellbeingPorts = {
  injuries: InjuryPort;
};
