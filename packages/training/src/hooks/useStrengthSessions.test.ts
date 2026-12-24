import { describe, expect, it } from "vitest";
import { optionalSessions } from "./useStrengthSessions";
import type { StrengthSession } from "../model/records";

const session: StrengthSession = { id: "s1", athleteId: "a", date: "2027-01-05", source: "manual", durationSeconds: 2700, createdAt: 1, updatedAt: 1 };

describe("optionalSessions", () => {
  it("passes the sessions through once they arrive", () => {
    expect(optionalSessions({ data: [session], error: null, loading: false })).toEqual({ sessions: [session], loading: false });
  });

  it("is loading while the first value is awaited", () => {
    expect(optionalSessions({ data: null, error: null, loading: true })).toEqual({ sessions: [], loading: true });
  });

  it("counts a failed read as no sessions, and not as loading, so the runs still show", () => {
    expect(optionalSessions({ data: null, error: new Error("permission_denied"), loading: false })).toEqual({ sessions: [], loading: false });
  });
});
