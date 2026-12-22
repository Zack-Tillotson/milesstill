"use client";

import { useEffect, useReducer, useState } from "react";
import { Alert, Anchor, Button, Group, Paper, Select, Stack, Text, Textarea, TextInput, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, PageHeader, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf } from "@milesstill/shared";
import { useAsyncValue } from "../../hooks/useData";
import { planRangeFor } from "../../model/planGrid";
import { hasFormErrors, newFormValues, formValuesOf, toSavePlanInput, validatePlanForm, type PlanFormValues } from "../../model/planForm";
import { initialPlanEditor, isDirty, planEditorReducer, type WorkoutInput } from "../../model/planEditor";
import type { RosterAthlete } from "../../model/planList";
import { useTrainingPorts } from "../../TrainingProvider";
import { AthletePreview } from "./components/AthletePreview";
import { PlanOverview } from "./components/PlanOverview";
import { WeekStructureEditor } from "./components/WeekStructureEditor";

export type PlanEditorViewProps = {
  /** The draft to edit. Undefined starts a new plan. */
  planId?: string;
  /** The coach. Defaults to the signed-in user. */
  coachId?: string;
  /** The coach's athletes. A draft is saved for one of them, and the plan goes to an athlete when it is assigned. */
  athletes: RosterAthlete[];
  /** The link back to the plans list. */
  listHref: string;
  /** Called with the plan id after a save. The app can put it in the address, so a reload keeps the plan. */
  onSaved?: (planId: string) => void;
};

// The plan editor (FR-005): the plan's details, its weeks of workouts, and a preview of what the athlete will see.
// Saves a draft. Assigning is on the plans list.
export function PlanEditorView({ planId, coachId: coachIdProp, athletes, listHref, onSaved }: PlanEditorViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const coachId = coachIdProp ?? session.uid;
  // The plan this editor opened with. A save changes the form's plan id, not this, so the form does not reload.
  const [openedPlanId] = useState(planId);
  const [today] = useState(() => dateKeyOf(new Date()));
  const draft = useAsyncValue(
    () => ports.authoring.getDraft(coachId, openedPlanId ?? ""),
    openedPlanId ? `draft|${coachId}|${openedPlanId}` : null,
  );

  const header = (
    <PageHeader title={openedPlanId ? "Edit plan" : "New plan"} back={<Anchor href={listHref}>Back to plans</Anchor>} />
  );

  if (openedPlanId) {
    if (draft.loading) {
      return (
        <Stack gap="lg">
          {header}
          <LoadingState label="Loading the plan" />
        </Stack>
      );
    }
    if (draft.error) {
      return (
        <Stack gap="lg">
          {header}
          <ErrorState message="The plan could not be loaded. Check your connection and try again." onRetry={draft.retry} />
        </Stack>
      );
    }
    if (draft.data === null) {
      return (
        <Stack gap="lg">
          {header}
          <EmptyState
            icon={<icons.plan size={40} weight="duotone" />}
            title="This plan was not found"
            description="It may have been deleted. Go back to your plans and choose another."
            action={
              <Button component="a" href={listHref}>
                Back to plans
              </Button>
            }
          />
        </Stack>
      );
    }
  }

  const initial: PlanFormValues = draft.data
    ? formValuesOf(draft.data)
    : newFormValues(athletes[0]?.athleteId ?? "", today);

  return (
    <PlanEditorForm
      key={openedPlanId ?? "new"}
      initial={initial}
      storedPlanId={openedPlanId}
      athletes={athletes}
      listHref={listHref}
      onSaved={onSaved}
    />
  );
}

type FormProps = {
  initial: PlanFormValues;
  storedPlanId?: string;
  athletes: RosterAthlete[];
  listHref: string;
  onSaved?: (planId: string) => void;
};

function PlanEditorForm({ initial, storedPlanId, athletes, listHref, onSaved }: FormProps) {
  const ports = useTrainingPorts();
  const [state, dispatch] = useReducer(planEditorReducer, undefined, () => initialPlanEditor(initial, storedPlanId));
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
      const result = await ports.authoring.saveDraft(toSavePlanInput(values, state.planId));
      dispatch({ type: "saveSucceeded", planId: result.planId });
      onSaved?.(result.planId);
    } catch {
      dispatch({ type: "saveFailed", message: "The plan was not saved. Check your connection and try again." });
    }
  }

  const field = (message: string | undefined) => (state.submitted ? message : undefined);
  const athleteOptions = athletes.map((a) => ({ value: a.athleteId, label: a.displayName }));
  const rosterHasAthlete = athletes.some((a) => a.athleteId === values.athleteId);
  if (values.athleteId && !rosterHasAthlete) {
    athleteOptions.push({ value: values.athleteId, label: "An athlete no longer on your roster" });
  }
  const athleteError = errors.details.athleteId && athletes.length === 0 ? "Invite an athlete first. A plan is saved for one athlete." : errors.details.athleteId;

  const status =
    state.saveStatus === "saving"
      ? "Saving the plan."
      : dirty
        ? "You have unsaved changes."
        : state.saveStatus === "saved"
          ? "Saved. The athlete sees the plan only after you assign it from the plans list. If it is already assigned, assign it again to send these changes."
          : null;

  return (
    <Stack gap="xl">
      <PageHeader
        title={state.planId ? "Edit plan" : "New plan"}
        description="Write the plan's weeks, then save it. The athlete sees it only after you assign it."
        back={<Anchor href={listHref}>Back to plans</Anchor>}
      />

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
          <Select
            label="Athlete"
            description={athletes.length > 0 ? "The draft is saved for this athlete. You can assign it to any athlete on your roster." : undefined}
            placeholder="Choose an athlete"
            data={athleteOptions}
            value={values.athleteId || null}
            onChange={(value) => dispatch({ type: "field", field: "athleteId", value: value ?? "" })}
            allowDeselect={false}
            disabled={athletes.length === 0}
            required
            error={field(athleteError)}
          />
          <TextInput
            label="Plan name"
            required
            value={values.name}
            onChange={(event) => dispatch({ type: "field", field: "name", value: event.currentTarget.value })}
            error={field(errors.details.name)}
          />
          <Textarea
            label="Description"
            description="Optional. Shown to the athlete with the plan."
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
              label="End date"
              required
              value={values.endDate}
              onChange={(event) => dispatch({ type: "field", field: "endDate", value: event.currentTarget.value })}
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
            The planned distance over the plan, and what is planned each week. The athlete sees the plan once you assign it.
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
