import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { equalTo, get, orderByChild, query, ref, set } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const profile = (overrides: Record<string, unknown> = {}) => ({
  coachId: COACH,
  displayName: "Coach Casey",
  bio: "Marathon coach.",
  qualifications: ["RRCA Level 1"],
  offerings: [],
  updatedAt: 1_700_000_000_000,
  ...overrides,
});

const invitation = (coachId: string) => ({
  id: "inv-1",
  coachId,
  coachDisplayName: "Coach Casey",
  status: "pending",
  createdAt: 1_700_000_000_000,
  expiresAt: 1_700_086_400_000,
});

describe("coach profiles are public to read and only the coach can write", () => {
  it("lets a signed-out visitor read a coach profile (public direct-link page, HLD 9.1 deviation)", async () => {
    await t.seed({ [`coachProfiles/${COACH}`]: profile() });
    await assertSucceeds(get(ref(t.anon(), `coachProfiles/${COACH}`)));
  });

  it("lets the coach write their own profile", async () => {
    await assertSucceeds(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile()));
  });

  it("refuses a different coach writing that profile", async () => {
    await assertFails(set(ref(t.as(OTHER_COACH, claims.coach), `coachProfiles/${COACH}`), profile()));
  });

  it("refuses a signed-out visitor writing a profile", async () => {
    await assertFails(set(ref(t.anon(), `coachProfiles/${COACH}`), profile()));
  });

  it("refuses an athlete (wrong role) writing a coach profile", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `coachProfiles/${ATHLETE}`), profile({ coachId: ATHLETE })));
  });

  it("refuses a suspended or pending coach writing their profile", async () => {
    await assertFails(set(ref(t.as(COACH, claims.suspendedCoach), `coachProfiles/${COACH}`), profile()));
    await assertFails(set(ref(t.as(COACH, claims.pendingCoach), `coachProfiles/${COACH}`), profile()));
  });

  it("refuses a profile whose coachId is not the path id, or with a blank or over-long name", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile({ coachId: OTHER_COACH })));
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile({ displayName: "" })));
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile({ displayName: "x".repeat(101) })));
    await assertSucceeds(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile({ displayName: "x".repeat(100) })));
  });

  it("refuses a bio over 2000 characters, and fields it does not know", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile({ bio: "b".repeat(2001) })));
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), profile({ isVerified: true })));
  });

  it("refuses a profile with no update time", async () => {
    const { updatedAt: _omit, ...rest } = profile();
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachProfiles/${COACH}`), rest));
  });
});

describe("invitations are read only by the coach who created them", () => {
  it("lets the creating coach read the invitation and list their own", async () => {
    await t.seed({ [`invitations/inv-1`]: invitation(COACH) });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), "invitations/inv-1")));
    await assertSucceeds(get(query(ref(t.as(COACH, claims.coach), "invitations"), orderByChild("coachId"), equalTo(COACH))));
  });

  it("refuses another coach reading it or listing invitations that are not theirs", async () => {
    await t.seed({ [`invitations/inv-1`]: invitation(COACH) });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), "invitations/inv-1")));
    await assertFails(get(query(ref(t.as(OTHER_COACH, claims.coach), "invitations"), orderByChild("coachId"), equalTo(COACH))));
  });

  it("refuses the invitee (an athlete), a signed-out visitor, and a suspended coach", async () => {
    await t.seed({ [`invitations/inv-1`]: invitation(COACH) });
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), "invitations/inv-1")));
    await assertFails(get(ref(t.anon(), "invitations/inv-1")));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), "invitations/inv-1")));
  });

  it("refuses every client write, since functions create, revoke, and accept invitations", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), "invitations/inv-2"), invitation(COACH)));
    await t.seed({ [`invitations/inv-1`]: invitation(COACH) });
    await assertFails(set(ref(t.as(COACH, claims.coach), "invitations/inv-1/status"), "revoked"));
  });
});

describe("relationships are read by the coach and the athlete in them", () => {
  it("lets the coach and the athlete read the relationship", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `relationships/${COACH}/${ATHLETE}`)));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `relationships/${COACH}/${ATHLETE}`)));
  });

  it("refuses a different coach and a different athlete", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `relationships/${COACH}/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `relationships/${COACH}/${ATHLETE}`)));
  });

  it("refuses a signed-out visitor, a suspended coach, and listing a coach's whole node as another coach", async () => {
    await t.seed(relationship(COACH, ATHLETE));
    await assertFails(get(ref(t.anon(), `relationships/${COACH}/${ATHLETE}`)));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), `relationships/${COACH}/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `relationships/${COACH}`)));
  });

  it("refuses every client write, since functions write relationships", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `relationships/${COACH}/${ATHLETE}`), { status: "active" }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `relationships/${COACH}/${ATHLETE}`), { status: "active" }));
  });
});

describe("athleteCoach is read by the athlete and their coach", () => {
  it("lets the athlete and their coach read the coach id", async () => {
    await t.seed({ [`athleteCoach/${ATHLETE}`]: COACH });
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), `athleteCoach/${ATHLETE}`)));
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `athleteCoach/${ATHLETE}`)));
  });

  it("refuses another coach, another athlete, and a signed-out visitor", async () => {
    await t.seed({ [`athleteCoach/${ATHLETE}`]: COACH });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `athleteCoach/${ATHLETE}`)));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), `athleteCoach/${ATHLETE}`)));
    await assertFails(get(ref(t.anon(), `athleteCoach/${ATHLETE}`)));
  });

  it("refuses every client write", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `athleteCoach/${ATHLETE}`), COACH));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), `athleteCoach/${ATHLETE}`), OTHER_COACH));
  });
});

describe("coach dashboards are read by their own coach only", () => {
  const dashboard = { athleteId: ATHLETE, displayName: "Sam", missedRuns7d: 0, plannedRuns7d: 3, completedRuns7d: 3, unreadMessages: 0, unreadComments: 0, updatedAt: 1 };

  it("lets the coach read their own dashboard", async () => {
    await t.seed({ [`coachDashboards/${COACH}/${ATHLETE}`]: dashboard });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `coachDashboards/${COACH}/${ATHLETE}`)));
  });

  it("refuses another coach, the athlete, a suspended coach, and a signed-out visitor", async () => {
    await t.seed({ [`coachDashboards/${COACH}/${ATHLETE}`]: dashboard });
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), `coachDashboards/${COACH}/${ATHLETE}`)));
    await assertFails(get(ref(t.as(ATHLETE, claims.athlete), `coachDashboards/${COACH}/${ATHLETE}`)));
    await assertFails(get(ref(t.as(COACH, claims.suspendedCoach), `coachDashboards/${COACH}/${ATHLETE}`)));
    await assertFails(get(ref(t.anon(), `coachDashboards/${COACH}/${ATHLETE}`)));
  });

  it("refuses every client write, since functions write the summary", async () => {
    await assertFails(set(ref(t.as(COACH, claims.coach), `coachDashboards/${COACH}/${ATHLETE}`), dashboard));
  });
});
