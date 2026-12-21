// In-memory coaching ports, for tests, Storybook, and the app's demo mode. Synchronous state behind promises.
import type { ClientSummary, CoachProfile, Invitation } from "../model/records";
import { INVITATION_LIFETIME_MS, invitationAcceptBlock, invitationExpiresAt, invitationStatusAt } from "../model/records";
import type { CoachingPorts, InvitationPreview } from "../ports";

import { demoIds } from "./demo";

export { demoCoaching, demoIds } from "./demo";

export type CoachingSeed = {
  invitations?: Invitation[];
  /** Athletes by coach id. A coach with no entry has no athletes. */
  clients?: Record<string, ClientSummary[]>;
  profiles?: CoachProfile[];
  /** The signed-in coach who creates invitations in this memory world. Defaults to the demo coach. */
  coach?: { coachId: string; displayName: string };
  /** The clock. Defaults to Date.now. */
  now?: () => number;
  /** Each answer waits this long, so a story can show its loading state. */
  delayMs?: number;
  /** When set, every read and write fails with this message, so a story can show its error state. */
  failWith?: string;
};

function wait(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `inv-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function createMemoryCoachingPorts(seed: CoachingSeed = {}): CoachingPorts {
  const now = seed.now ?? (() => Date.now());
  const delay = seed.delayMs ?? 0;
  const invitations = new Map<string, Invitation>((seed.invitations ?? []).map((i) => [i.id, { ...i }]));
  const clients = new Map<string, ClientSummary[]>(Object.entries(seed.clients ?? {}).map(([k, v]) => [k, [...v]]));
  const profiles = new Map<string, CoachProfile>((seed.profiles ?? []).map((p) => [p.coachId, { ...p }]));
  const coach = seed.coach ?? { coachId: demoIds.coachId, displayName: demoIds.coachName };
  const invitationListeners = new Map<string, Set<() => void>>();
  const clientListeners = new Map<string, Set<() => void>>();

  /** Answer after the delay, or fail with the seeded failure. Every port call goes through here. */
  async function answer<T>(value: () => T): Promise<T> {
    await wait(delay);
    if (seed.failWith) throw new Error(seed.failWith);
    return value();
  }

  function listenTo(map: Map<string, Set<() => void>>, key: string, emit: () => void, onError?: (error: Error) => void) {
    if (seed.failWith) {
      const timer = setTimeout(() => onError?.(new Error(seed.failWith)), delay);
      return () => clearTimeout(timer);
    }
    const listeners = map.get(key) ?? new Set<() => void>();
    map.set(key, listeners);
    const deliver = () => emit();
    listeners.add(deliver);
    const timer = setTimeout(deliver, delay);
    return () => {
      clearTimeout(timer);
      listeners.delete(deliver);
    };
  }

  function notify(map: Map<string, Set<() => void>>, key: string) {
    for (const fn of map.get(key) ?? []) fn();
  }

  function invitationsOf(coachId: string): Invitation[] {
    return [...invitations.values()].filter((i) => i.coachId === coachId).map((i) => ({ ...i }));
  }

  return {
    invitations: {
      preview: (invitationId) =>
        answer<InvitationPreview | null>(() => {
          const invitation = invitations.get(invitationId);
          if (!invitation) return null;
          return {
            coachDisplayName: invitation.coachDisplayName,
            ...(invitation.athleteLabel ? { athleteLabel: invitation.athleteLabel } : {}),
            status: invitationStatusAt(invitation, now()),
            expiresAt: invitation.expiresAt,
          };
        }),

      accept: (invitationId) =>
        answer(() => {
          const invitation = invitations.get(invitationId);
          if (!invitation) throw new Error("This invitation could not be found.");
          const block = invitationAcceptBlock(invitation, now(), false);
          if (block) throw new Error(`This invitation cannot be accepted (${block}).`);
          const startedAt = now();
          invitations.set(invitationId, { ...invitation, status: "accepted", acceptedBy: "memory-athlete", acceptedAt: startedAt });
          notify(invitationListeners, invitation.coachId);
          return { coachId: invitation.coachId, coachDisplayName: invitation.coachDisplayName, startedAt };
        }),

      create: (input) =>
        answer(() => {
          const createdAt = now();
          const id = newId();
          const label = input.athleteLabel?.trim();
          invitations.set(id, {
            id,
            coachId: coach.coachId,
            coachDisplayName: coach.displayName,
            ...(label ? { athleteLabel: label } : {}),
            status: "pending",
            createdAt,
            expiresAt: invitationExpiresAt(createdAt),
          });
          notify(invitationListeners, coach.coachId);
          return { invitationId: id, expiresAt: createdAt + INVITATION_LIFETIME_MS };
        }),

      revoke: (invitationId) =>
        answer(() => {
          const invitation = invitations.get(invitationId);
          if (!invitation) throw new Error("This invitation could not be found.");
          if (invitationStatusAt(invitation, now()) !== "pending") throw new Error("Only an open invitation can be revoked.");
          invitations.set(invitationId, { ...invitation, status: "revoked" });
          notify(invitationListeners, invitation.coachId);
        }),

      subscribe: (coachId, onChange, onError) =>
        listenTo(
          invitationListeners,
          coachId,
          () => onChange(invitationsOf(coachId)),
          onError,
        ),
    },

    clients: {
      subscribe: (coachId, onChange, onError) =>
        listenTo(
          clientListeners,
          coachId,
          () => onChange((clients.get(coachId) ?? []).map((c) => ({ ...c }))),
          onError,
        ),
    },

    relationships: {
      end: (athleteId) =>
        answer(() => {
          const current = clients.get(coach.coachId) ?? [];
          if (!current.some((c) => c.athleteId === athleteId)) throw new Error("That athlete is not on your roster.");
          clients.set(
            coach.coachId,
            current.filter((c) => c.athleteId !== athleteId),
          );
          notify(clientListeners, coach.coachId);
        }),
    },

    profiles: {
      get: (coachId) =>
        answer(() => {
          const profile = profiles.get(coachId);
          if (!profile) return null;
          return { ...profile, qualifications: [...profile.qualifications], offerings: profile.offerings.map((o) => ({ ...o })) };
        }),
      save: (profile) =>
        answer(() => {
          profiles.set(profile.coachId, { ...profile });
        }),
    },
  };
}
