import { canDecideApplication, canSetUserStatus, ROLE_GRANTED_ON_APPROVAL, type CoachApplication } from "../model/records";
import { parsePreferences, type UserPreferences } from "../model/preferences";
import { validateReason } from "../model/validation";
import { sortUsers } from "../model/users";
import type { IdentityPorts, UserSummary, Unsubscribe } from "../ports";
import { parseRoles } from "../roles";
import { demoIdentity, type IdentitySeed } from "./demoIdentity";

/**
 * In-memory identity ports. Every call resolves as a promise, as the database would. A write checks the
 * same rules the callables check, so a story shows the same refusals the app would.
 */
export function createMemoryIdentityPorts(seed: IdentitySeed = demoIdentity): IdentityPorts {
  const users = new Map<string, UserSummary>(seed.users.map((u) => [u.uid, { ...u, roles: [...u.roles] }]));
  const applications = new Map<string, CoachApplication>(seed.applications.map((a) => [a.uid, { ...a }]));
  const preferences = new Map<string, UserPreferences>(Object.entries(seed.preferences ?? {}).map(([uid, p]) => [uid, { ...p }]));
  const preferenceListeners = new Map<string, Set<() => void>>();
  const userListeners = new Set<() => void>();
  const applicationListeners = new Set<() => void>();

  const copyUser = (u: UserSummary): UserSummary => ({ ...u, roles: [...u.roles] });
  const copyApplication = (a: CoachApplication): CoachApplication => ({ ...a });

  // Each subscriber is called once with the current value, then on every change.
  function subscribe<T>(listeners: Set<() => void>, read: () => T, onChange: (value: T) => void): Unsubscribe {
    const notify = () => onChange(read());
    listeners.add(notify);
    queueMicrotask(notify);
    return () => {
      listeners.delete(notify);
    };
  }
  const changed = (listeners: Set<() => void>) => listeners.forEach((notify) => notify());

  const allUsers = () => sortUsers([...users.values()]).map(copyUser);
  const allApplications = () => [...applications.values()].map(copyApplication);

  function requireUser(uid: string): UserSummary {
    const found = users.get(uid);
    if (!found) throw new Error(`No user ${uid}.`);
    return found;
  }

  return {
    profiles: {
      async get(uid) {
        const found = users.get(uid);
        return found ? copyUser(found) : null;
      },
    },

    preferences: {
      subscribe(uid, onChange) {
        const listeners = preferenceListeners.get(uid) ?? new Set<() => void>();
        preferenceListeners.set(uid, listeners);
        return subscribe(listeners, () => preferences.get(uid) ?? null, onChange);
      },
      async save(uid, next) {
        const checked = parsePreferences(next);
        if (!checked) throw new Error("Choose miles or kilometers.");
        preferences.set(uid, checked);
        changed(preferenceListeners.get(uid) ?? new Set());
      },
    },

    applications: {
      async get(uid) {
        const found = applications.get(uid);
        return found ? copyApplication(found) : null;
      },

      async submit({ reason }) {
        const problem = validateReason(reason);
        if (problem) throw new Error(problem);
        if (applications.has(seed.currentUid)) throw new Error("You have already applied.");

        const createdAt = Date.now();
        const me = users.get(seed.currentUid);
        applications.set(seed.currentUid, {
          uid: seed.currentUid,
          displayName: me?.displayName ?? "",
          email: me?.email ?? "",
          reason: reason.trim(),
          status: "pending",
          createdAt,
        });
        if (me) users.set(seed.currentUid, { ...me, status: "pending" });
        changed(applicationListeners);
        changed(userListeners);
        return { status: "pending", createdAt };
      },

      async list() {
        return allApplications();
      },

      subscribe(onChange) {
        return subscribe(applicationListeners, allApplications, onChange);
      },
    },

    admin: {
      async listUsers() {
        return allUsers();
      },

      subscribeUsers(onChange) {
        return subscribe(userListeners, allUsers, onChange);
      },

      async decideApplication({ uid, decision, note }) {
        const application = applications.get(uid);
        if (!application) throw new Error(`No application from ${uid}.`);
        if (!canDecideApplication(application.status)) throw new Error("This application has already been decided.");

        const decidedAt = Date.now();
        applications.set(uid, {
          ...application,
          status: decision,
          decidedAt,
          decidedBy: seed.currentUid,
          ...(note ? { note } : {}),
        });

        // Approval grants the coach role. Either decision makes the account active (ADR-005, A8).
        const applicant = users.get(uid);
        if (applicant) {
          const roles = decision === "approved" ? parseRoles([...applicant.roles, ROLE_GRANTED_ON_APPROVAL]) : applicant.roles;
          users.set(uid, { ...applicant, roles, status: "active" });
        }
        changed(applicationListeners);
        changed(userListeners);
        return { status: decision, decidedAt };
      },

      async setRoles({ uid, roles }) {
        const target = requireUser(uid);
        const next = parseRoles(roles);
        users.set(uid, { ...target, roles: next });
        changed(userListeners);
        return { roles: next };
      },

      async setStatus({ uid, status }) {
        const target = requireUser(uid);
        if (!canSetUserStatus(target.status, status)) throw new Error("This account cannot change to that status.");
        users.set(uid, { ...target, status });
        changed(userListeners);
        return { status };
      },
    },
  };
}
