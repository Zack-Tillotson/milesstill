import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, set } from "firebase/database";
import { ADMIN, ATHLETE, claims, COACH, OTHER_ATHLETE, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const profile = { displayName: "Sam Runner", email: "sam@example.com", createdAt: 1_700_000_000_000 };
const application = { uid: ATHLETE, displayName: "Sam Runner", email: "sam@example.com", reason: "I coach runners.", status: "pending", createdAt: 1 };

describe("roles and status: the owner reads them; functions write them", () => {
  it("lets the owner read their own roles and status, including while suspended", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" } });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `users/${ATHLETE}/roles`)));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `users/${ATHLETE}/status`)));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.suspendedAthlete), `users/${ATHLETE}/status`)));
  });

  it("refuses another user, a coach, and a signed-out visitor reading them", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" } });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `users/${ATHLETE}/roles`)));
    await assertFails(get(ref(t.as(COACH, claims.coach), `users/${ATHLETE}/status`)));
    await assertFails(get(ref(t.anon(), `users/${ATHLETE}/roles`)));
  });

  it("refuses the owner writing their own roles or status, even as an admin or a coach", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `users/${ATHLETE}/roles`), ["admin", "athlete"]));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `users/${ATHLETE}/status`), "active"));
    await assertFails(set(ref(t.as(COACH, claims.coach), `users/${COACH}/roles`), ["admin", "coach"]));
  });

  it("refuses an admin writing roles or status, since setRoles and setStatus do it", async () => {
    await assertFails(set(ref(t.as(ADMIN, claims.admin), `users/${ATHLETE}/roles`), ["coach"]));
    await assertFails(set(ref(t.as(ADMIN, claims.admin), `users/${ATHLETE}/status`), "suspended"));
  });
});

describe("the admin lists users; everyone else reads only their own record", () => {
  it("lets an active admin read any user record and list them", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" }, [`users/${COACH}`]: { profile, roles: ["coach"], status: "active" } });
    await assertSucceeds(get(ref(t.as(ADMIN, claims.admin), `users/${ATHLETE}`)));
    await assertSucceeds(get(ref(t.as(ADMIN, claims.admin), "users")));
  });

  it("refuses a coach or an athlete listing users, or reading another user's record", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" } });
    await assertFails(get(ref(t.as(COACH, claims.coach), "users")));
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), "users")));
    await assertFails(get(ref(t.as(COACH, claims.coach), `users/${ATHLETE}`)));
  });

  it("refuses a suspended admin and a signed-out visitor listing users", async () => {
    await assertFails(get(ref(t.as(ADMIN, { roles: { admin: true }, status: "suspended" }), "users")));
    await assertFails(get(ref(t.anon(), "users")));
  });
});

describe("coach applications: the owner and an admin read them; functions write them", () => {
  it("lets the owner read their own application, even while it is pending", async () => {
    await t.seed({ [`applications/${ATHLETE}`]: application });
    await assertSucceeds(get(ref(t.as(ATHLETE, { status: "pending" }), `applications/${ATHLETE}`)));
  });

  it("lets an active admin read any application, and the whole list", async () => {
    await t.seed({ [`applications/${ATHLETE}`]: application });
    await assertSucceeds(get(ref(t.as(ADMIN, claims.admin), `applications/${ATHLETE}`)));
    await assertSucceeds(get(ref(t.as(ADMIN, claims.admin), "applications")));
  });

  it("refuses another user, a coach, a suspended admin, and a signed-out visitor", async () => {
    await t.seed({ [`applications/${ATHLETE}`]: application });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `applications/${ATHLETE}`)));
    await assertFails(get(ref(t.as(COACH, claims.coach), `applications/${ATHLETE}`)));
    await assertFails(get(ref(t.as(ADMIN, { roles: { admin: true }, status: "suspended" }), "applications")));
    await assertFails(get(ref(t.anon(), `applications/${ATHLETE}`)));
  });

  it("refuses every client write, since submitApplication and decideApplication write them", async () => {
    await assertFails(set(ref(t.as(ATHLETE, { status: "pending" }), `applications/${ATHLETE}`), application));
    await assertFails(set(ref(t.as(ADMIN, claims.admin), `applications/${ATHLETE}/status`), "approved"));
    await t.seed({ [`applications/${ATHLETE}`]: application });
    await assertFails(set(ref(t.as(ATHLETE, { status: "pending" }), `applications/${ATHLETE}/reason`), "changed"));
  });
});

describe("preferences: the owner chooses their own unit (D-120)", () => {
  const path = `users/${ATHLETE}/preferences`;

  it("lets the owner choose miles or kilometers", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" } });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path), { units: "mi" }));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path), { units: "km" }));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path)));
  });

  it("refuses any other unit, or extra fields", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" } });
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path), { units: "yards" }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path), { units: "mi", theme: "dark" }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path), { units: 5 }));
  });

  it("refuses a suspended owner, another user, and a coach", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active" } });
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), path), { units: "km" }));
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), path), { units: "km" }));
    await assertFails(set(ref(t.as(COACH, claims.coach), path), { units: "km" }));
  });

  it("lets the owner and an admin read it, and refuses everyone else", async () => {
    await t.seed({ [`users/${ATHLETE}`]: { profile, roles: ["athlete"], status: "active", preferences: { units: "mi" } } });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path)));
    await assertSucceeds(get(ref(t.as(ADMIN, claims.admin), path)));
    await assertFails(get(ref(t.as(COACH, claims.coach), path)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path)));
  });
});
