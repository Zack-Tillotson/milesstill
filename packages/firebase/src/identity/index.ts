// The Firebase implementation of the identity ports. Reads go through the database SDK; every write
// calls a callable (contracts.ts), so the function re-checks the caller. See docs/development/feature-guide.md.
import { get, onValue, ref, set } from "firebase/database";
import { parsePreferences } from "@milesstill/identity/model/preferences";
import type { AdminPort, AgentKeysPort, ApplicationPort, IdentityPorts, PreferencesPort, ProfilePort, Unsubscribe } from "@milesstill/identity";
import { callIdentity } from "../callables";
import type { DataDeps } from "../data";
import { applicationPath, applicationsPath, userPreferencesPath, userProfilePath, userRolesPath, userStatusPath, usersPath } from "../paths";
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

  // The user's own choices. The owner writes them straight to the database: the rules check the owner, the
  // unit and a suspended account, and nothing here needs a function to re-check.
  const preferences: PreferencesPort = {
    subscribe: (uid, onChange, onError) => watch(userPreferencesPath(uid), parsePreferences)(onChange, onError),
    async save(uid, next) {
      const checked = parsePreferences(next);
      if (!checked) throw new Error("Choose miles or kilometers.");
      await set(ref(db, userPreferencesPath(uid)), checked);
    },
  };

  // Keys are read and written only through callables: the database keeps their hashes where no client can read.
  const agentKeys: AgentKeysPort = {
    async list() {
      return (await callIdentity(app, "listAgentKeys", {})).keys;
    },
    create: (input) => callIdentity(app, "createAgentKey", input),
    async revoke(keyId) {
      await callIdentity(app, "revokeAgentKey", { keyId });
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

  return { profiles, preferences, agentKeys, applications, admin };
}
