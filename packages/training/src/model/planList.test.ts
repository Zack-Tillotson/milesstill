import { describe, expect, it } from "vitest";
import type { Plan, PlanDraft, PlannedWorkout } from "./records";
import { assignConfirmation, assignedNotice, assignedStatusText, buildPlanList, deleteDraftConfirmation, planDatesLabel, removeConfirmation, removedNotice, workoutCountLabel, type RosterAthlete } from "./planList";

const alex: RosterAthlete = { athleteId: "athlete-alex", displayName: "Alex Chen" };
const jo: RosterAthlete = { athleteId: "athlete-jo", displayName: "Jo Park" };

function planOf(id: string, overrides: Partial<Plan> = {}): Plan {
  return {
    id,
    athleteId: "athlete-alex",
    coachId: "coach-sam",
    name: `Plan ${id}`,
    startDate: "2027-03-01",
    endDate: "2027-04-11",
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function draftOf(id: string, workoutIds: string[], overrides: Partial<Plan> = {}): PlanDraft {
  const plan = planOf(id, { athleteId: "athlete-jo", ...overrides });
  const workouts: Record<string, PlannedWorkout> = {};
  for (const wid of workoutIds) {
    workouts[wid] = { id: wid, planId: id, athleteId: "athlete-jo", date: "2027-03-02", title: "Run", type: "easy" };
  }
  return { plan, workouts };
}

describe("planDatesLabel", () => {
  it("shows both dates and the year once", () => {
    expect(planDatesLabel("2027-03-01", "2027-04-11")).toBe("1 Mar to 11 Apr 2027");
  });
});

describe("workoutCountLabel", () => {
  it("uses the singular for one", () => {
    expect(workoutCountLabel(0)).toBe("0 workouts");
    expect(workoutCountLabel(1)).toBe("1 workout");
    expect(workoutCountLabel(12)).toBe("12 workouts");
  });
});

describe("assignedStatusText", () => {
  it("names the athletes a plan is assigned to", () => {
    expect(assignedStatusText([])).toBe("Not assigned yet");
    expect(assignedStatusText(["Alex Chen"])).toBe("Assigned to Alex Chen");
    expect(assignedStatusText(["Alex Chen", "Jo Park"])).toBe("Assigned to Alex Chen and Jo Park");
    expect(assignedStatusText(["A", "B", "C"])).toBe("Assigned to A, B and C");
  });
});

describe("buildPlanList", () => {
  it("counts each draft's workouts and says where it is not yet assigned", () => {
    const list = buildPlanList([draftOf("p1", ["w1", "w2"])], [{ athlete: alex, plans: [] }]);
    expect(list.drafts).toEqual([
      {
        planId: "p1",
        athleteId: "athlete-jo",
        name: "Plan p1",
        dates: "1 Mar to 11 Apr 2027",
        workoutCount: 2,
        workoutLabel: "2 workouts",
        assignedTo: [],
        changesNotSent: false,
        statusText: "Not assigned yet",
      },
    ]);
  });

  it("matches a draft to the athletes whose assigned plans carry its id", () => {
    const list = buildPlanList(
      [draftOf("p1", ["w1"])],
      [
        { athlete: alex, plans: [planOf("p1")] },
        { athlete: jo, plans: [planOf("p2")] },
      ],
    );
    expect(list.drafts[0].assignedTo).toEqual(["Alex Chen"]);
    expect(list.drafts[0].statusText).toBe("Assigned to Alex Chen");
  });

  it("lists assigned plans per athlete, newest first, and keeps athletes with none", () => {
    const list = buildPlanList(
      [],
      [
        { athlete: alex, plans: [planOf("old", { updatedAt: 1 }), planOf("new", { updatedAt: 5 })] },
        { athlete: jo, plans: [] },
      ],
    );
    expect(list.assigned).toEqual([
      {
        athleteId: "athlete-alex",
        displayName: "Alex Chen",
        plans: [
          { planId: "new", athleteId: "athlete-alex", name: "Plan new", dates: "1 Mar to 11 Apr 2027" },
          { planId: "old", athleteId: "athlete-alex", name: "Plan old", dates: "1 Mar to 11 Apr 2027" },
        ],
      },
      { athleteId: "athlete-jo", displayName: "Jo Park", plans: [] },
    ]);
  });

  it("lists the newest draft first", () => {
    const older = draftOf("older", [], { updatedAt: 1 });
    const newer = draftOf("newer", [], { updatedAt: 9 });
    const list = buildPlanList([older, newer], []);
    expect(list.drafts.map((row) => row.planId)).toEqual(["newer", "older"]);
  });
});

describe("assignConfirmation", () => {
  it("says the athlete will see the workouts, and what a second assignment does", () => {
    const copy = assignConfirmation({ athleteName: "Jo Park", planName: "Autumn 10 K", workoutCount: 12 });
    expect(copy.title).toBe('Assign "Autumn 10 K" to Jo Park?');
    expect(copy.body).toContain("Jo Park will see these 12 workouts in their week straight away.");
    expect(copy.body).toContain("its earlier workouts are replaced");
    expect(copy.confirmLabel).toBe("Yes, assign to Jo Park");
  });

  it("uses the singular for one workout", () => {
    expect(assignConfirmation({ athleteName: "Jo Park", planName: "P", workoutCount: 1 }).body).toContain("will see this workout");
  });

  it("says so when the plan has no workouts", () => {
    expect(assignConfirmation({ athleteName: "Jo Park", planName: "P", workoutCount: 0 }).body).toContain("has no workouts yet");
  });
});

describe("assignedNotice", () => {
  it("confirms what happened", () => {
    expect(assignedNotice({ athleteName: "Jo Park", workoutCount: 1 })).toBe("Assigned to Jo Park. 1 workout is now in their week.");
    expect(assignedNotice({ athleteName: "Jo Park", workoutCount: 3 })).toBe("Assigned to Jo Park. 3 workouts are now in their week.");
    expect(assignedNotice({ athleteName: "Jo Park", workoutCount: 0 })).toBe("Assigned to Jo Park. The plan has no workouts yet.");
  });
});

describe("changes not sent", () => {
  const roster = { athlete: { athleteId: "alex", displayName: "Alex Chen" }, plans: [] as Plan[] };
  const draft = (updatedAt: number): PlanDraft => ({
    plan: { id: "p1", athleteId: "alex", coachId: "coach", name: "Build", startDate: "2027-01-04", endDate: "2027-01-31", createdAt: 1, updatedAt },
    workouts: {},
  } as unknown as PlanDraft);

  it("is not flagged for a draft that has never been assigned", () => {
    const [row] = buildPlanList([draft(500)], [roster]).drafts;
    expect(row.changesNotSent).toBe(false);
    expect(row.statusText).toBe("Not assigned yet");
  });

  it("is flagged when the draft was saved after the last assignment", () => {
    const sent = { ...roster, plans: [{ id: "p1", athleteId: "alex", coachId: "coach", name: "Build", startDate: "2027-01-04", endDate: "2027-01-31", createdAt: 1, updatedAt: 400 } as Plan] };
    const [row] = buildPlanList([draft(500)], [sent]).drafts;
    expect(row.changesNotSent).toBe(true);
    expect(row.statusText).toBe("Assigned to Alex Chen. Changes not sent yet.");
  });

  it("is not flagged once the plan has been assigned after the last save", () => {
    const sent = { ...roster, plans: [{ id: "p1", athleteId: "alex", coachId: "coach", name: "Build", startDate: "2027-01-04", endDate: "2027-01-31", createdAt: 1, updatedAt: 600 } as Plan] };
    const [row] = buildPlanList([draft(500)], [sent]).drafts;
    expect(row.changesNotSent).toBe(false);
    expect(row.statusText).toBe("Assigned to Alex Chen");
  });
});

describe("removal and deletion copy", () => {
  it("says the workouts leave the athlete's week, that matched runs stay, and that the draft is kept", () => {
    const copy = removeConfirmation({ athleteName: "Alex Chen", planName: "Spring build", workoutCount: 12 });
    expect(copy.title).toBe('Remove "Spring build" from Alex Chen?');
    expect(copy.body).toContain("12 workouts come out of Alex Chen's week");
    expect(copy.body).toContain("stays, but is no longer matched");
    expect(copy.body).toContain("The draft is kept");
    expect(copy.confirmLabel).toBe("Yes, remove from Alex Chen");
  });

  it("uses the singular and handles a plan with no workouts", () => {
    expect(removeConfirmation({ athleteName: "Alex", planName: "P", workoutCount: 1 }).body).toContain("1 workout come out");
    expect(removeConfirmation({ athleteName: "Alex", planName: "P", workoutCount: 0 }).body).toContain("It has no workouts.");
  });

  it("says a draft delete changes nothing for the athlete", () => {
    const copy = deleteDraftConfirmation({ planName: "Autumn 10 K", workoutCount: 3 });
    expect(copy.title).toBe('Delete the draft "Autumn 10 K"?');
    expect(copy.body).toContain("3 workouts are deleted with it");
    expect(copy.body).toContain("No athlete sees the draft");
  });
});

describe("assigned rows", () => {
  it("carries the athlete id, so a plan can be removed from the right athlete", () => {
    const list = buildPlanList([], [{ athlete: alex, plans: [{ id: "p9", athleteId: alex.athleteId, coachId: "c", name: "Spring", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 }] }]);
    expect(list.assigned[0].plans[0]).toMatchObject({ planId: "p9", athleteId: alex.athleteId, name: "Spring" });
  });
});

describe("the assigned row's workout count, and the removal notice", () => {
  it("takes the count from the coach's draft of the plan, and leaves it out once the draft is gone", () => {
    const plan = { id: "p9", athleteId: alex.athleteId, coachId: "c", name: "Spring", startDate: "2027-02-01", endDate: "2027-02-07", createdAt: 1, updatedAt: 1 };
    const withDraft = buildPlanList([draftOf("p9", ["w1", "w2", "w3"])], [{ athlete: alex, plans: [plan] }]);
    expect(withDraft.assigned[0].plans[0].workoutCount).toBe(3);
    const withoutDraft = buildPlanList([], [{ athlete: alex, plans: [plan] }]);
    expect(withoutDraft.assigned[0].plans[0].workoutCount).toBeUndefined();
  });

  it("says how many workouts left and how many runs lost their match", () => {
    expect(removedNotice({ athleteName: "Alex", planName: "Spring", workoutCount: 155, clearedRunCount: 0 })).toBe("Spring is off Alex's plans. 155 workouts left their week.");
    expect(removedNotice({ athleteName: "Alex", planName: "Spring", workoutCount: 1, clearedRunCount: 2 })).toContain("2 runs are no longer matched");
  });

  it("words the removal copy without a count when the count is not known", () => {
    expect(removeConfirmation({ athleteName: "Alex", planName: "P" }).body).toContain("Its workouts come out of Alex's week");
  });
});
