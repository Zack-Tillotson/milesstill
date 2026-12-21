import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { get, ref, set, update } from "firebase/database";

// These run against the Realtime Database emulator, started by `pnpm test:rules`.
// They try to break the rules, not only to confirm the normal path.
const rules = readFileSync(fileURLToPath(new URL("../../../database.rules.json", import.meta.url)), "utf-8");

let env: RulesTestEnvironment;

beforeAll(async () => {
  const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? "127.0.0.1:9100").split(":");
  env = await initializeTestEnvironment({
    projectId: "demo-miles-still",
    database: { rules, host, port: Number(port) },
  });
});
afterAll(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearDatabase();
});

const validProfile = (overrides: Record<string, unknown> = {}) => ({
  displayName: "Sam Runner",
  email: "sam@example.com",
  createdAt: 1_700_000_000_000,
  ...overrides,
});

const alice = () => env.authenticatedContext("alice").database();
const bob = () => env.authenticatedContext("bob").database();
const signedOut = () => env.unauthenticatedContext().database();

describe("who can read and write a profile", () => {
  it("lets a signed-in user create their own profile and read it back", async () => {
    await assertSucceeds(set(ref(alice(), "users/alice/profile"), validProfile()));
    await assertSucceeds(get(ref(alice(), "users/alice")));
  });

  it("refuses a signed-out visitor, for both reading and writing", async () => {
    await assertFails(set(ref(signedOut(), "users/alice/profile"), validProfile()));
    await assertFails(get(ref(signedOut(), "users/alice")));
  });

  it("refuses a suspended owner writing their own profile", async () => {
    const suspended = env.authenticatedContext("dana", { status: "suspended" }).database();
    await assertFails(set(ref(suspended, "users/dana/profile"), validProfile()));
  });

  it("refuses writing another user's profile", async () => {
    await assertFails(set(ref(bob(), "users/alice/profile"), validProfile()));
  });

  it("refuses reading another user's record", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await set(ref(ctx.database(), "users/alice/profile"), validProfile());
    });
    await assertFails(get(ref(bob(), "users/alice")));
    await assertFails(get(ref(bob(), "users/alice/profile")));
  });
});

describe("roles and status belong to the server", () => {
  it("refuses a user writing their own roles or status", async () => {
    await assertFails(set(ref(alice(), "users/alice/roles"), ["admin"]));
    await assertFails(set(ref(alice(), "users/alice/status"), "active"));
  });

  it("lets the owner read roles the server wrote, but not change them", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await set(ref(ctx.database(), "users/alice"), { profile: validProfile(), roles: ["athlete"], status: "active" });
    });
    await assertSucceeds(get(ref(alice(), "users/alice/roles")));
    await assertFails(set(ref(alice(), "users/alice/roles"), ["admin", "athlete"]));
  });

  it("refuses a multi-path update that hides a role change inside a legitimate edit", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await set(ref(ctx.database(), "users/alice"), { profile: validProfile(), roles: ["athlete"] });
    });
    await assertFails(update(ref(alice(), "users/alice"), { "profile/displayName": "New Name", roles: ["admin"] }));
  });
});

describe("what a profile may contain", () => {
  it("requires a display name, an email, and a creation time", async () => {
    await assertFails(set(ref(alice(), "users/alice/profile"), { email: "a@example.com", createdAt: 1 }));
    await assertFails(set(ref(alice(), "users/alice/profile"), { displayName: "A", createdAt: 1 }));
    await assertFails(set(ref(alice(), "users/alice/profile"), { displayName: "A", email: "a@example.com" }));
  });

  it("refuses an empty or over-long display name", async () => {
    await assertFails(set(ref(alice(), "users/alice/profile"), validProfile({ displayName: "" })));
    await assertFails(set(ref(alice(), "users/alice/profile"), validProfile({ displayName: "x".repeat(101) })));
    await assertSucceeds(set(ref(alice(), "users/alice/profile"), validProfile({ displayName: "x".repeat(100) })));
  });

  it("refuses fields it does not know, and a creation time that is not a number", async () => {
    await assertFails(set(ref(alice(), "users/alice/profile"), validProfile({ isAdmin: true })));
    await assertFails(set(ref(alice(), "users/alice/profile"), validProfile({ createdAt: "yesterday" })));
  });

  it("allows an optional photo address, within a length limit", async () => {
    await assertSucceeds(set(ref(alice(), "users/alice/profile"), validProfile({ photoURL: "https://example.com/p.png" })));
    await assertFails(set(ref(alice(), "users/alice/profile"), validProfile({ photoURL: "h".repeat(2049) })));
  });
});

describe("changing a profile after it exists", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await set(ref(ctx.database(), "users/alice/profile"), validProfile());
    });
  });

  it("lets the owner change their display name", async () => {
    await assertSucceeds(update(ref(alice(), "users/alice/profile"), { displayName: "Sam R." }));
  });

  it("refuses changing the creation time", async () => {
    await assertFails(update(ref(alice(), "users/alice/profile"), { createdAt: 2_000_000_000_000 }));
  });

  it("refuses deleting the profile", async () => {
    await assertFails(set(ref(alice(), "users/alice/profile"), null));
  });
});

describe("everything else stays closed", () => {
  it("refuses reading or writing outside the user's own record", async () => {
    await assertFails(get(ref(alice(), "/")));
    await assertFails(get(ref(alice(), "users")));
    await assertFails(set(ref(alice(), "anything"), { a: 1 }));
    await assertFails(set(ref(alice(), "users/alice/other"), { a: 1 }));
  });
});
