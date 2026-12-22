import { describe, expect, it } from "vitest";
import { attachmentPath, type Attachment } from "@milesstill/media/model";
import {
  hasErrors,
  healInjury,
  healedInjuries,
  historyOf,
  openInjuries,
  reportInjury,
  severityRank,
  shortDate,
  trendBetween,
  trendsByUpdate,
  updateInjury,
  validateReport,
  validateUpdate,
  worstOpenSeverity,
  type ReportForm,
} from "./injury";
import type { Injury, InjuryUpdate } from "./records";

const photo = (id: string): Attachment => ({ id, path: attachmentPath("ath", id), contentType: "image/jpeg", bytes: 1000, width: 800, height: 600 });
const report = () => reportInjury({ title: "  Left calf ", severity: "noticed", startedOn: "2027-01-04", note: " Tight. ", attachments: [photo("p1")] }, { injuryId: "i1", updateId: "u1" }, "ath", 1000);

describe("severity and trend", () => {
  it("ranks the three steps, worst highest", () => {
    expect(["noticed", "managing", "needs-attention"].map((s) => severityRank(s as never))).toEqual([0, 1, 2]);
  });

  it("says whether an injury got better, stayed the same or got worse", () => {
    expect(trendBetween("needs-attention", "managing")).toBe("better");
    expect(trendBetween("managing", "managing")).toBe("same");
    expect(trendBetween("noticed", "needs-attention")).toBe("worse");
  });
});

describe("reportInjury", () => {
  it("makes an open injury and its first update, trimming the text", () => {
    const { injury, update } = report();
    expect(injury).toEqual({ id: "i1", athleteId: "ath", title: "Left calf", severity: "noticed", status: "open", startedOn: "2027-01-04", createdAt: 1000, updatedAt: 1000 });
    expect(update).toEqual({ id: "u1", injuryId: "i1", kind: "reported", severity: "noticed", note: "Tight.", attachments: [photo("p1")], createdAt: 1000 });
  });

  it("leaves the note out when there is none, and has no trend yet", () => {
    const { injury, update } = reportInjury({ title: "Knee", severity: "managing", startedOn: "2027-01-04", note: "   " }, { injuryId: "i", updateId: "u" }, "ath", 1);
    expect(update).not.toHaveProperty("note");
    expect(update.attachments).toEqual([]);
    expect(injury).not.toHaveProperty("trend");
  });
});

describe("updateInjury", () => {
  it("moves the injury to the new severity, records the trend, and adds an entry to the history", () => {
    const { injury } = report();
    const next = updateInjury(injury, { severity: "needs-attention", note: "Worse." }, "u2", 2000);
    expect(next.injury).toMatchObject({ severity: "needs-attention", trend: "worse", updatedAt: 2000, createdAt: 1000, status: "open" });
    expect(next.update).toMatchObject({ id: "u2", injuryId: "i1", kind: "update", severity: "needs-attention", note: "Worse.", createdAt: 2000 });
  });

  it("does not change the injury it was given", () => {
    const { injury } = report();
    updateInjury(injury, { severity: "managing" }, "u2", 2000);
    expect(injury.severity).toBe("noticed");
  });

  it("refuses to update a healed injury", () => {
    const healed = healInjury(report().injury, {}, "u3", 3000).injury;
    expect(() => updateInjury(healed, { severity: "managing" }, "u4", 4000)).toThrow(/healed/);
  });
});

describe("healInjury", () => {
  it("closes the injury, keeps its severity, and adds a last entry", () => {
    const { injury, update } = healInjury(updateInjury(report().injury, { severity: "managing" }, "u2", 2000).injury, { note: "All gone." }, "u3", 3000);
    expect(injury).toMatchObject({ status: "healed", healedAt: 3000, updatedAt: 3000, severity: "managing" });
    expect(update).toMatchObject({ kind: "healed", severity: "managing", note: "All gone." });
  });

  it("cannot heal an injury twice", () => {
    const healed = healInjury(report().injury, {}, "u3", 3000).injury;
    expect(() => healInjury(healed, {}, "u4", 4000)).toThrow(/already healed/);
  });
});

describe("lists and history", () => {
  const injury = (id: string, severity: Injury["severity"], updatedAt: number, status: Injury["status"] = "open", healedAt?: number): Injury => ({
    id, athleteId: "ath", title: id, severity, status, startedOn: "2027-01-04", createdAt: 1, updatedAt, ...(healedAt ? { healedAt } : {}),
  });

  it("lists open injuries worst first, then the most recently updated", () => {
    const list = [injury("a", "noticed", 5), injury("b", "needs-attention", 1), injury("c", "noticed", 9), injury("d", "managing", 1, "healed", 1)];
    expect(openInjuries(list).map((i) => i.id)).toEqual(["b", "c", "a"]);
  });

  it("lists healed injuries, most recently healed first", () => {
    const list = [injury("a", "noticed", 1, "healed", 10), injury("b", "noticed", 1, "healed", 30), injury("c", "noticed", 1)];
    expect(healedInjuries(list).map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("finds the worst open severity, ignoring healed ones, and null when none are open", () => {
    expect(worstOpenSeverity([injury("a", "noticed", 1), injury("b", "managing", 1), injury("c", "needs-attention", 1, "healed", 1)])).toBe("managing");
    expect(worstOpenSeverity([])).toBeNull();
    expect(worstOpenSeverity([injury("c", "needs-attention", 1, "healed", 1)])).toBeNull();
  });

  const update = (id: string, createdAt: number, severity: InjuryUpdate["severity"], kind: InjuryUpdate["kind"] = "update"): InjuryUpdate => ({
    id, injuryId: "i1", kind, severity, attachments: [], createdAt,
  });

  it("puts the newest entry first", () => {
    expect(historyOf([update("a", 1, "noticed", "reported"), update("c", 3, "managing"), update("b", 2, "needs-attention")]).map((u) => u.id)).toEqual(["c", "b", "a"]);
  });

  it("says how each entry moved against the one before, and nothing for the first or the healed one", () => {
    const trends = trendsByUpdate([update("a", 1, "noticed", "reported"), update("b", 2, "needs-attention"), update("c", 3, "managing"), update("d", 4, "managing", "healed")]);
    expect(trends.get("a")).toBeUndefined();
    expect(trends.get("b")).toBe("worse");
    expect(trends.get("c")).toBe("better");
    expect(trends.has("d")).toBe(false);
  });
});

describe("shortDate", () => {
  it("reads like the rest of the app: weekday, day and month", () => {
    expect(shortDate("2026-12-22")).toBe("Tue 22 Dec");
    expect(shortDate("2027-01-04")).toBe("Mon 4 Jan");
  });
});

describe("validation", () => {
  const today = "2027-01-10";
  const form = (overrides: Partial<ReportForm> = {}): ReportForm => ({ title: "Left calf", severity: "managing", startedOn: "2027-01-08", note: "", attachments: [], ...overrides });

  it("accepts a title, a severity and a day that is not in the future", () => {
    expect(validateReport(form(), today)).toEqual({});
    expect(hasErrors(validateReport(form(), today))).toBe(false);
  });

  it("asks for what it is, how it is, and a day that is not in the future", () => {
    expect(validateReport(form({ title: "  " }), today).title).toMatch(/Say what it is/);
    expect(validateReport(form({ title: "x".repeat(81) }), today).title).toMatch(/under 80/);
    expect(validateReport(form({ severity: null }), today).severity).toMatch(/Choose how it is/);
    expect(validateReport(form({ startedOn: "2027-01-11" }), today).startedOn).toMatch(/future/);
    expect(validateReport(form({ startedOn: "yesterday" }), today).startedOn).toMatch(/Choose the day/);
  });

  it("limits the note and the photos", () => {
    expect(validateReport(form({ note: "x".repeat(2001) }), today).note).toMatch(/under 2,000/);
    expect(validateReport(form({ attachments: ["a", "b", "c", "d", "e"].map(photo) }), today).attachments).toMatch(/up to 4/);
    expect(validateUpdate({ severity: "noticed", note: "x".repeat(2000), attachments: [] })).toEqual({});
    expect(validateUpdate({ severity: null, note: "", attachments: [] }).severity).toMatch(/Choose how it is/);
  });
});
