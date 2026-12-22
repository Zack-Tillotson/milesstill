// Identity callables (contract: packages/identity/src/contracts.ts).
import type { CoachApplication, IdentityCallables, Role, UserStatus } from "@milesstill/identity";
import { ROLE_GRANTED_ON_APPROVAL, canDecideApplication, canSetUserStatus } from "@milesstill/identity/model/records";
import { wouldLeaveNoActiveAdmin } from "@milesstill/identity/model/users";
import { ROLES } from "@milesstill/identity/roles";
import { applicationPath } from "@milesstill/firebase/paths";
import { callableDefiner } from "../lib/callable";
import { transactFrom } from "../lib/transactions";
import { commitAccount, authUser, clean, readAccountState, readUserSummaries, uidOf } from "../lib/accounts";
import { withAdminLock } from "../lib/adminLock";
import { failedPrecondition, notFound } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<IdentityCallables>();

/** A display name for an application: the Auth name, or the email's first part, never empty. */
function applicantName(displayName: string | undefined, email: string): string {
  return (displayName?.trim() || email.split("@")[0] || "Applicant").slice(0, 100);
}

export const submitApplication = define("submitApplication", {
  access: access.submitApplication,
  parse: (data) => {
    const input = v.requireObject(data);
    return { reason: v.requireString(input, "reason", { max: 1000 }) };
  },
  run: async ({ reason }, caller, deps) => {
    const uid = uidOf(caller);
    const user = await authUser(deps, uid);
    const email = user.email?.trim();
    if (!email) throw failedPrecondition("Your Google account has no email address, so an application cannot be sent.");

    const createdAt = deps.now();
    const application: CoachApplication = {
      uid,
      displayName: applicantName(user.displayName, email),
      email,
      reason,
      status: "pending",
      createdAt,
    };
    // The transaction creates the application only when none exists, so two submits cannot both succeed.
    const created = await deps.db.ref(applicationPath(uid)).transaction((current) => (current ? undefined : clean(application)));
    if (!created.committed) throw failedPrecondition("You have already applied.");

    // A new account becomes pending. An account that already has a status keeps it.
    const account = await readAccountState(deps.db, uid);
    await commitAccount(deps, uid, { roles: account.roles, status: account.status ?? "pending" });
    return { status: "pending", createdAt };
  },
});

export const decideApplication = define("decideApplication", {
  access: access.decideApplication,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      uid: v.requireId(input, "uid"),
      decision: v.requireEnum(input, "decision", ["approved", "rejected"] as const),
      note: v.optionalString(input, "note", { max: 500 }),
    };
  },
  run: async ({ uid: target, decision, note }, caller, deps) => {
    const admin = uidOf(caller);
    const application = (await deps.db.ref(applicationPath(target)).get()).val() as CoachApplication | null;
    if (!application) throw notFound("No application for this account.");
    if (!canDecideApplication(application.status)) throw failedPrecondition("This application was already decided.");

    const account = await readAccountState(deps.db, target);
    if (decision === "approved" && account.status === "suspended") {
      throw failedPrecondition("This account is suspended. Restore it before approving the application.");
    }

    // The decision is recorded first, in a transaction, so two admins cannot both decide it.
    const decidedAt = deps.now();
    const gate = await transactFrom(deps.db.ref(applicationPath(target)), application, (current: CoachApplication | null) => {
      if (!current || !canDecideApplication(current.status)) return undefined;
      return clean({ ...current, status: decision, decidedAt, decidedBy: admin, note });
    });
    if (!gate.committed) throw failedPrecondition("This application was already decided.");

    // Approval grants coach and activates the account. Rejection keeps the account usable (A8): a
    // pending account becomes active with no coach role, and a suspended account stays suspended.
    const approved = decision === "approved";
    const roles = approved
      ? [...new Set<Role>([...account.roles, ROLE_GRANTED_ON_APPROVAL])]
      : account.roles.filter((role) => role !== ROLE_GRANTED_ON_APPROVAL);
    const status: UserStatus | undefined = approved || account.status === "pending" ? "active" : account.status;
    await commitAccount(deps, target, { roles, status });
    return { status: decision, decidedAt };
  },
});

export const setRoles = define("setRoles", {
  access: access.setRoles,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      uid: v.requireId(input, "uid"),
      roles: v.requireArray(input, "roles", { max: ROLES.length }, (role) => v.requireEnum({ role }, "role", ROLES)),
    };
  },
  run: async ({ uid: target, roles }, _caller, deps) => {
    await authUser(deps, target);
    const next = [...new Set(roles)];
    // The last-admin check and the write happen under the admin lock, so a concurrent change cannot slip between them.
    return withAdminLock(deps, async () => {
      const users = await readUserSummaries(deps.db);
      if (wouldLeaveNoActiveAdmin(users, target, { roles: next })) {
        throw failedPrecondition("At least one active admin must remain.");
      }
      const current = await readAccountState(deps.db, target);
      await commitAccount(deps, target, { roles: next, status: current.status });
      return { roles: next };
    });
  },
});

export const setStatus = define("setStatus", {
  access: access.setStatus,
  parse: (data) => {
    const input = v.requireObject(data);
    return {
      uid: v.requireId(input, "uid"),
      status: v.requireEnum(input, "status", ["active", "suspended"] as const),
    };
  },
  run: async ({ uid: target, status }, _caller, deps) => {
    await authUser(deps, target);
    return withAdminLock(deps, async () => {
      const current = await readAccountState(deps.db, target);
      // A pending account changes status only through a decision on its application (identity rules).
      if (current.status !== undefined && !canSetUserStatus(current.status, status)) {
        throw failedPrecondition(
          current.status === "pending"
            ? "This account is pending. Decide its application first."
            : `This account is already ${current.status}.`,
        );
      }
      const users = await readUserSummaries(deps.db);
      if (wouldLeaveNoActiveAdmin(users, target, { status })) {
        throw failedPrecondition("At least one active admin must remain.");
      }
      await commitAccount(deps, target, { roles: current.roles, status });
      return { status };
    });
  },
});
