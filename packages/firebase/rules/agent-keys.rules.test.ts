import { describe, it } from "vitest";
import { assertFails } from "@firebase/rules-unit-testing";
import { get, ref, set, update } from "firebase/database";
import { VISITOR, ATHLETE, claims, OTHER_ATHLETE, useRulesEnv } from "./helpers";

// Agent keys (D-124, D-125) are written and read only by functions. The `private` tree and the bookkeeping
// paths have no client rule, so every client is refused, including the owner, the admin and a coach.
const t = useRulesEnv();

const KEY_ID = "0123456789abcdef";
const keyPath = `private/agentKeys/${ATHLETE}/${KEY_ID}`;
const indexPath = `private/agentKeyIndex/${KEY_ID}`;
const auditPath = `auditLog/${ATHLETE}/entry-1`;
const idempotencyPath = `idempotency/${ATHLETE}/run-1`;
const rateLimitPath = `rateLimits/${KEY_ID}/2027-01-09T10`;

const keyRecord = { name: "Assistant", scopes: ["plan:read"], createdAt: 1, expiresAt: 2, secretHash: "a".repeat(64) };

const owner = () => t.as(ATHLETE, claims.athlete);
const coach = () => t.as(VISITOR, claims.visitor);
const admin = () => t.as(VISITOR, claims.visitor);

describe("agent key records: no client reads or writes them", () => {
  it("refuses the owner reading or writing their own key record, so the hash never leaves the server", async () => {
    await t.seed({ [keyPath]: keyRecord });
    await assertFails(get(ref(owner(), keyPath)));
    await assertFails(get(ref(owner(), `private/agentKeys/${ATHLETE}`)));
    await assertFails(set(ref(owner(), keyPath), keyRecord));
    await assertFails(update(ref(owner(), keyPath), { revokedAt: 3 }));
  });

  it("refuses the key index to every client, so a key id cannot be looked up from the app", async () => {
    await t.seed({ [indexPath]: ATHLETE });
    await assertFails(get(ref(owner(), indexPath)));
    await assertFails(get(ref(admin(), indexPath)));
    await assertFails(set(ref(owner(), indexPath), OTHER_ATHLETE));
  });

  it("refuses the private tree as a whole, to the admin and to a signed-out visitor", async () => {
    await t.seed({ [keyPath]: keyRecord });
    await assertFails(get(ref(admin(), "private")));
    await assertFails(get(ref(t.anon(), keyPath)));
  });
});

describe("bookkeeping: audit, idempotency and rate limits are server-only", () => {
  it("refuses every client read and write of the audit log, including the owner's own entries", async () => {
    await t.seed({ [auditPath]: { method: "POST", route: "POST /v1/me/logs", status: 201, keyId: KEY_ID, at: 1 } });
    await assertFails(get(ref(owner(), auditPath)));
    await assertFails(get(ref(admin(), auditPath)));
    await assertFails(set(ref(owner(), auditPath), { status: 200 }));
    await assertFails(set(ref(owner(), `auditLog/${ATHLETE}/forged`), { status: 201 }));
  });

  it("refuses every client read and write of idempotency records", async () => {
    await t.seed({ [idempotencyPath]: { status: 201, body: {}, at: 1 } });
    await assertFails(get(ref(owner(), idempotencyPath)));
    await assertFails(set(ref(owner(), idempotencyPath), { status: 201, body: {} }));
    await assertFails(get(ref(admin(), idempotencyPath)));
  });

  it("refuses every client read and write of rate limit counters, so a client cannot reset its own count", async () => {
    await t.seed({ [rateLimitPath]: { count: 60 } });
    await assertFails(get(ref(owner(), rateLimitPath)));
    await assertFails(set(ref(owner(), rateLimitPath), { count: 0 }));
    await assertFails(set(ref(owner(), `rateLimits/${KEY_ID}`), null));
  });
});
