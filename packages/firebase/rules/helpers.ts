// Shared setup for the database rules tests. Each test file gets its own emulator environment, a way to
// seed data past the rules, and the claim shapes the functions write (see docs/development/notes/rules.md).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { ref, update } from "firebase/database";
import { ref as storageRef, uploadBytes } from "firebase/storage";
import { afterAll, beforeAll, beforeEach } from "vitest";

export const rules = readFileSync(fileURLToPath(new URL("../../../database.rules.json", import.meta.url)), "utf-8");
export const storageRules = readFileSync(fileURLToPath(new URL("../../../storage.rules", import.meta.url)), "utf-8");

/** The custom claims the functions set: `roles` is a map of role to true, `status` is a string. */
export type Claims = { roles?: { admin?: true; coach?: true; athlete?: true }; status?: "active" | "suspended" | "pending" };

export const claims = {
  athlete: { roles: { athlete: true }, status: "active" },
  coach: { roles: { coach: true }, status: "active" },
  admin: { roles: { admin: true }, status: "active" },
  suspendedCoach: { roles: { coach: true }, status: "suspended" },
  suspendedAthlete: { roles: { athlete: true }, status: "suspended" },
  pendingCoach: { roles: { coach: true }, status: "pending" },
  noStatusAthlete: { roles: { athlete: true } },
  noRole: { status: "active" },
} satisfies Record<string, Claims>;

// Fixed ids for the roster every area uses:
// the athlete (ATHLETE) and their coach (COACH), a different athlete and coach, and an admin.
export const ATHLETE = "ath-a";
export const COACH = "coach-a";
export const OTHER_ATHLETE = "ath-b";
export const OTHER_COACH = "coach-b";
export const ADMIN = "admin-a";

/** Set several paths at once, past the rules. Use it to seed the data a test needs. */
export async function seed(env: RulesTestEnvironment, writes: Record<string, unknown>): Promise<void> {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await update(ref(ctx.database()), writes);
  });
}

/** The coaching link the functions write: relationships/{coach}/{athlete} and athleteCoach/{athlete}. */
export function relationship(coachId: string, athleteId: string, status: "active" | "ended" = "active") {
  return {
    [`relationships/${coachId}/${athleteId}`]: { coachId, athleteId, athleteDisplayName: "Sam", status, startedAt: 1_700_000_000_000 },
    [`athleteCoach/${athleteId}`]: coachId,
  };
}

/**
 * Sets up the emulator environment for one test file, and returns helpers for it. Call once at the top
 * of a test file. Each test starts with an empty database.
 */
export function useRulesEnv() {
  let env: RulesTestEnvironment | undefined;

  beforeAll(async () => {
    const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? "127.0.0.1:9100").split(":");
    const [storageHost, storagePort] = (process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? "127.0.0.1:9199").split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-miles-still",
      database: { rules, host, port: Number(port) },
      storage: { rules: storageRules, host: storageHost, port: Number(storagePort) },
    });
  });
  afterAll(async () => {
    await env?.cleanup();
  });
  beforeEach(async () => {
    await env?.clearDatabase();
  });

  const ready = (): RulesTestEnvironment => {
    if (!env) throw new Error("The rules test environment is not ready.");
    return env;
  };

  return {
    /** A database handle signed in as `uid`, with the given claims. */
    as: (uid: string, c: Claims) => ready().authenticatedContext(uid, c as Record<string, unknown>).database(),
    /** A database handle for a signed-out visitor. */
    anon: () => ready().unauthenticatedContext().database(),
    /** Seed data past the rules. */
    seed: (writes: Record<string, unknown>) => seed(ready(), writes),
    /** A Storage handle signed in as `uid`, with the given claims. */
    storageAs: (uid: string, c: Claims) => ready().authenticatedContext(uid, c as Record<string, unknown>).storage(),
    /** A Storage handle for a signed-out visitor. */
    storageAnon: () => ready().unauthenticatedContext().storage(),
    /** Put an object in Storage past the rules, to test what a rule says about one that already exists. */
    seedObject: (path: string, bytes: Uint8Array, contentType = "image/jpeg") =>
      ready().withSecurityRulesDisabled(async (ctx) => {
        await uploadBytes(storageRef(ctx.storage(), path), bytes, { contentType });
      }),
  };
}
