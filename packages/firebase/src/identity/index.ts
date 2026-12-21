// The Firebase implementation of the identity ports. Reads go through the database SDK; every write
// calls a callable (contracts.ts), so the function re-checks the caller. See docs/development/feature-guide.md.
import { get, onValue, ref } from "firebase/database";
import type { AdminPort, ApplicationPort, IdentityPorts, ProfilePort, Unsubscribe } from "@milestill/identity";
import { callIdentity } from "../callables";
import type { DataDeps } from "../data";
import { applicationPath, applicationsPath, userProfilePath, userRolesPath, userStatusPath, usersPath } from "../paths";
import { toApplication, toApplications, toUserSummaries, toUserSummary } from "./mapping";

export function createIdentityPorts(deps: DataDeps): IdentityPorts {
  const { app, db } = deps;

  const readValue = async (path: string): Promise<unknown> => (await get(ref(db, path))).val();

  // Calls back now and on each change. A read error goes to onError and never grants anything.
  function watch<T>(path: string, map: (value: unknown) => T) {
    return (onChange: (value: T) => void, onError?: (error: unknown) => void): Unsubscribe =>
      onValue(
        ref(db, path),
        (snapshot) => onChange(map(snapshot.val())),
        (error) => onError?.(error),
      );
  }

  const profiles: ProfilePort = {
    async get(uid) {
      const [profile, roles, status] = await Promise.all([
        readValue(userProfilePath(uid)),
        readValue(userRolesPath(uid)),
        readValue(userStatusPath(uid)),
      ]);
      // Without a profile there is no name or email to show, so the account reads as not set up.
      if (profile === null || profile === undefined) return null;
      return toUserSummary(uid, { profile, roles, status });
    },
  };

  const applications: ApplicationPort = {
    async get(uid) {
      return toApplication(uid, await readValue(applicationPath(uid)));
    },
    submit: (input) => callIdentity(app, "submitApplication", input),
    async list() {
      return toApplications(await readValue(applicationsPath));
    },
    subscribe: watch(applicationsPath, toApplications),
  };

  const admin: AdminPort = {
    async listUsers() {
      return toUserSummaries(await readValue(usersPath));
    },
    subscribeUsers: watch(usersPath, toUserSummaries),
    decideApplication: (input) => callIdentity(app, "decideApplication", input),
    setRoles: (input) => callIdentity(app, "setRoles", input),
    setStatus: (input) => callIdentity(app, "setStatus", input),
  };

  return { profiles, applications, admin };
}
