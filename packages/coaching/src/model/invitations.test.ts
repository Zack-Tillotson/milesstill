import { describe, expect, it } from "vitest";
import type { Invitation } from "./records";
import { ATHLETE_LABEL_MAX, cleanAthleteLabel, invitationRows, previewState } from "./invitations";

const created = Date.UTC(2026, 11, 20, 9, 0);
const day = 24 * 60 * 60 * 1000;

function invitation(overrides: Partial<Invitation> & { id: string }): Invitation {
  return {
    coachId: "sam",
    coachDisplayName: "Sam Rivera",
    status: "pending",
    createdAt: created,
    expiresAt: created + day,
    ...overrides,
  };
}

describe("cleanAthleteLabel", () => {
  it("returns undefined for blank text", () => {
    expect(cleanAthleteLabel("   ")).toBeUndefined();
  });
  it("trims and collapses spaces", () => {
    expect(cleanAthleteLabel("  Alex   Chen ")).toBe("Alex Chen");
  });
  it("cuts to the limit", () => {
    expect(cleanAthleteLabel("x".repeat(ATHLETE_LABEL_MAX + 10))).toHaveLength(ATHLETE_LABEL_MAX);
  });
});

describe("invitationRows", () => {
  it("orders newest first and derives the status at now", () => {
    const rows = invitationRows(
      [invitation({ id: "old", createdAt: created - day, expiresAt: created }), invitation({ id: "new" })],
      created + 1,
    );
    expect(rows.map((r) => r.id)).toEqual(["new", "old"]);
    expect(rows[0]).toMatchObject({ derivedStatus: "pending", revocable: true });
    expect(rows[1]).toMatchObject({ derivedStatus: "expired", revocable: false });
  });
  it("marks a pending invitation past expiry as expired", () => {
    const [row] = invitationRows([invitation({ id: "a" })], created + day);
    expect(row.derivedStatus).toBe("expired");
  });
  it("does not allow revoking an accepted invitation", () => {
    const [row] = invitationRows([invitation({ id: "a", status: "accepted", acceptedBy: "u1", acceptedAt: created + 5 })], created + 6);
    expect(row).toMatchObject({ derivedStatus: "accepted", revocable: false });
  });
});

describe("previewState", () => {
  const expiresAt = created + day;
  it("is valid while pending and before expiry", () => {
    expect(previewState({ status: "pending", expiresAt }, created + 1)).toBe("valid");
  });
  it("is expired at or after expiry", () => {
    expect(previewState({ status: "pending", expiresAt }, expiresAt)).toBe("expired");
  });
  it("reports revoked and accepted as stored", () => {
    expect(previewState({ status: "revoked", expiresAt }, created + 1)).toBe("revoked");
    expect(previewState({ status: "accepted", expiresAt }, created + 1)).toBe("accepted");
  });
});
