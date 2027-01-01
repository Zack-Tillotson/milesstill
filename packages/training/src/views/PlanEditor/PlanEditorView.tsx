"use client";

import { useEffect, useReducer, useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text, Textarea, TextInput, Title } from "@mantine/core";
import { ErrorState, LoadingState, PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf } from "@milesstill/shared";
import { useAsyncValue, useLiveValue } from "../../hooks/useData";
import { planRangeFor } from "../../model/planGrid";
import { hasFormErrors, newFormValues, formValuesOf, toSavePlanInput, validatePlanForm, type PlanFormValues } from "../../model/planForm";
import { initialPlanEditor, isDirty, planEditorReducer, type WorkoutInput } from "../../model/planEditor";
import type { PlannedWorkout } from "../../model/records";
import type { RaceSummary } from "../../components/RaceCountdown/RaceCountdown";
import { useTrainingPorts } from "../../TrainingProvider";
import { PlanOverview } from "./components/PlanOverview";
import { WeekStructureEditor } from "./components/WeekStructureEditor";

export type PlanEditorViewProps = {
  /**
   * The owner's race (ADR-027). The plan ends on its date, so the end date is shown, not typed. Null or missing: no race
   * is saved yet, and the end date stays as the plan has it.
   */
  race?: RaceSummary | null;
};

// The owner's plan (FR-005): its dates, its description, and its weeks of workouts. There is one plan, and it is edited
// in place. Saving writes the plan and makes the owner's workouts the ones on this page.
export function PlanEditorView({ race = null }: PlanEditorViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = session.uid;
  const [today] = useState(() => dateKeyOf(new Date()));
  const plan = useAsyncValue(() => ports.plans.getPlan(athleteId), athleteId);
  // The workouts of the stored plan, read over its dates. They are read once, when the form opens with them.
  const range = plan.data ? { from: plan.data.startDate, to: plan.data.endDate } : null;
  const workouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => (range ? ports.plans.subscribeWorkouts(athleteId, range.from, range.to, onData, onError) : () => undefined),
    range ? `plan-workouts|${athleteId}|${range.from}|${range.to}` : null,
  );

  const header = <PageHeader title="Plan" description="Write the plan's weeks, then save it. Saving changes your week straight away." />;

  if (plan.loading || workouts.loading) {
    return (
      <Stack gap="xl">
        {header}
        <LoadingState label="Loading your plan" />
      </Stack>
    );
  }

  if (plan.error || workouts.error) {
    return (
      <Stack gap="xl">
        {header}
        <ErrorState
          message="Your plan could not be loaded. Check your connection and try again."
          onRetry={() => {
            plan.retry();
            workouts.retry();
          }}
        />
      </Stack>
    );
  }

  const initial: PlanFormValues = plan.data ? formValuesOf(plan.data, workouts.data ?? []) : newFormValues(today);
  return <PlanEditorForm initial={initial} race={race} />;
}

/** The line that says how many runs lost their match when a save removed the workouts they were matched to (D-126). */
function clearedRunsText(count: number): string {
  if (count === 0) return "Saved.";
  return `Saved. ${count === 1 ? "1 run is" : `${count} runs are`} no longer matched to a planned workout.`;
}

type FormProps = { initial: PlanFormValues; race: RaceSummary | null };

function PlanEditorForm({ initial, race }: FormProps) {
  const ports = useTrainingPorts();
  const [state, dispatch] = useReducer(planEditorReducer, initial, initialPlanEditor);
  const [savedText, setSavedText] = useState<string | null>(null);
  const { values } = state;
  const errors = validatePlanForm(values);
  const failed = state.submitted && hasFormErrors(errors);
  const range = planRangeFor(values.startDate, values.endDate);
  const dirty = isDirty(state);
  const saving = state.saveStatus === "saving";

  // Leaving with unsaved changes asks first. In-app links are full page loads, so the browser prompt covers them.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    dispatch({ type: "submitted" });
    if (hasFormErrors(validatePlanForm(values))) return;
    dispatch({ type: "saveStarted" });
    try {
      const result = await ports.planEdit.save(toSavePlanInput(values));
      dispatch({ type: "saveSucceeded" });
      setSavedText(clearedRunsText(result.clearedRunCount));
    } catch {
      dispatch({ type: "saveFailed", message: "The plan was not saved. Check your connection and try again." });
    }
  }

  const field = (message: string | undefined) => (state.submitted ? message : undefined);

  const status =
    state.saveStatus === "saving"
      ? "Saving the plan."
      : dirty
        ? "You have unsaved changes."
        : state.saveStatus === "saved"
          ? (savedText ?? "Saved.")
          : null;

  return (
    <Stack gap="xl">
      <PageHeader title={race ? race.name : "Plan"} description="Write the plan's weeks, then save it. Saving changes your week straight away." />

      {failed ? (
        <Alert color="error" variant="light" role="alert">
          Fix the fields marked below. Nothing was saved.
        </Alert>
      ) : null}

      <Paper component="section" withBorder p="md" radius="md" aria-labelledby="details-heading">
        <Stack gap="md">
          <Title order={2} size="h3" id="details-heading">
            Plan details
          </Title>
          <Textarea
            label="Description"
            description="Optional."
            autosize
            minRows={2}
            value={values.description}
            onChange={(event) => dispatch({ type: "field", field: "description", value: event.currentTarget.value })}
            error={field(errors.details.description)}
          />
          <Group grow align="flex-start" gap="md">
            <TextInput
              type="date"
              label="Start date"
              required
              value={values.startDate}
              onChange={(event) => dispatch({ type: "field", field: "startDate", value: event.currentTarget.value })}
              error={field(errors.details.startDate)}
            />
            <TextInput
              type="date"
              label={race ? "Race day" : "End date"}
              description={race ? "The plan ends on the race. Change the race to move it." : "Save the race to make the plan end on race day."}
              readOnly
              value={values.endDate}
              error={field(errors.details.endDate)}
            />
          </Group>
          <Text size="sm" c="dimmed">
            A plan can run for 52 weeks at most.
          </Text>
        </Stack>
      </Paper>

      <Stack component="section" gap="md" aria-labelledby="overview-heading">
        <Stack gap={4}>
          <Title order={2} size="h3" id="overview-heading">
            How the plan adds up
          </Title>
          <Text size="sm" c="dimmed">
            The planned distance over the plan. Each week below shows its totals.
          </Text>
        </Stack>
        <PlanOverview startDate={values.startDate} endDate={values.endDate} workouts={values.workouts} />
      </Stack>

      <Stack component="section" gap="md" aria-labelledby="weeks-heading">
        <Title order={2} size="h3" id="weeks-heading">
          Weeks
        </Title>
        {field(errors.details.workouts) ? (
          <Text size="sm" c="error">
            {errors.details.workouts}
          </Text>
        ) : null}
        <WeekStructureEditor
          range={range}
          workouts={values.workouts}
          errors={errors.workouts}
          showErrors={state.submitted}
          onSave={(workouts: WorkoutInput[]) => workouts.forEach((workout) => dispatch({ type: "upsertWorkout", workout }))}
          onRemove={(key) => dispatch({ type: "removeWorkout", key })}
        />
      </Stack>

      <Stack gap="sm">
        {state.saveStatus === "error" && state.saveError ? (
          <Alert color="error" variant="light" role="alert">
            <Stack gap="xs">
              <Text size="sm">{state.saveError}</Text>
              <Group>
                <Button variant="default" size="sm" onClick={() => void save()} disabled={saving}>
                  Try again
                </Button>
              </Group>
            </Stack>
          </Alert>
        ) : null}
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Text size="sm" role="status" aria-live="polite" c={dirty ? "dimmed" : undefined}>
            {status}
          </Text>
          <Button onClick={() => void save()} loading={saving}>
            Save plan
          </Button>
        </Group>
      </Stack>
    </Stack>
  );
}
