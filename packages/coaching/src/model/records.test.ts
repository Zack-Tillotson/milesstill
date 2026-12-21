import { describe, expect, it } from "vitest";
import {
  canRevokeInvitation,
  INVITATION_LIFETIME_MS,
  invitationAcceptBlock,
  invitationExpiresAt,
  invitationStatusAt,
} from "./records";

const created = Date.UTC(2026, 11, 20, 9, 0);
const open = { status: "pending" as const, expiresAt: invitationExpiresAt(created) };

describe("invitationExpiresAt", () => {
  it("is one day after creation", () => {
    expect(invitationExpiresAt(created)).toBe(created + 24 * 60 * 60 * 1000);
    expect(INVITATION_LIFETIME_MS).toBe(86_400_000);
  });
});

describe("invitationStatusAt", () => {
  it("is pending before expiry", () => {
    expect(invitationStatusAt(open, open.expiresAt - 1)).toBe("pending");
  });

  it("is expired from the expiry instant on", () => {
    expect(invitationStatusAt(open, open.expiresAt)).toBe("expired");
  });

  it("keeps a terminal status", () => {
    expect(invitationStatusAt({ status: "revoked", expiresAt: open.expiresAt }, open.expiresAt + 1)).toBe("revoked");
    expect(invitationStatusAt({ status: "accepted", expiresAt: open.expiresAt }, open.expiresAt + 1)).toBe("accepted");
  });
});

describe("invitationAcceptBlock", () => {
  it("lets an athlete without a coach accept an open invitation", () => {
    expect(invitationAcceptBlock(open, created + 1, false)).toBeNull();
  });

  it("blocks a revoked, accepted, or expired invitation", () => {
    expect(invitationAcceptBlock({ ...open, status: "revoked" }, created + 1, false)).toBe("revoked");
    expect(invitationAcceptBlock({ ...open, status: "accepted" }, created + 1, false)).toBe("accepted");
    expect(invitationAcceptBlock(open, open.expiresAt, false)).toBe("expired");
  });

  it("blocks an athlete who already has a coach", () => {
    expect(invitationAcceptBlock(open, created + 1, true)).toBe("already-has-coach");
  });

  it("reports the stored state before the expiry check", () => {
    expect(invitationAcceptBlock({ ...open, status: "revoked" }, open.expiresAt + 1, true)).toBe("revoked");
  });
});

describe("canRevokeInvitation", () => {
  it("allows revoking only an open invitation", () => {
    expect(canRevokeInvitation(open, created + 1)).toBe(true);
    expect(canRevokeInvitation({ ...open, status: "accepted" }, created + 1)).toBe(false);
    expect(canRevokeInvitation({ ...open, status: "revoked" }, created + 1)).toBe(false);
    expect(canRevokeInvitation(open, open.expiresAt)).toBe(false);
  });
});
