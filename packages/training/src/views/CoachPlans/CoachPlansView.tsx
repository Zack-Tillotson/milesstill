"use client";

import { useState } from "react";
import { Alert, Button, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, PageHeader, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { assignedNotice, buildPlanList, removeConfirmation, removedNotice, type RosterAthlete } from "../../model/planList";
import { ReviewedAction } from "../../components/ReviewedAction/ReviewedAction";
import { useTrainingPorts } from "../../TrainingProvider";
import { DraftRow } from "./components/DraftRow";
import { usePlanList } from "./hooks/usePlanList";

export type CoachPlansViewProps = {
  /** The coach. Defaults to the signed-in user. */
  coachId?: string;
  /** The coach's athletes, from the roster. The app passes them, so this view does not read coaching. */
  athletes: RosterAthlete[];
  /** The link to edit a draft, for its plan id. The app builds it. */
  editHref: (planId: string) => string;
  /** The link to start a new plan. */
  newHref: string;
};

// The coach's plans (FR-005): drafts they are writing, and the plans assigned to each athlete. A draft is seen only
// by the coach until it is assigned.
export function CoachPlansView({ coachId: coachIdProp, athletes, editHref, newHref }: CoachPlansViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const coachId = coachIdProp ?? session.uid;
  const list = usePlanList(ports.authoring, coachId, athletes);
  const [notice, setNotice] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);

  const newPlan = (
    <Button component="a" href={newHref} leftSection={<icons.add aria-hidden="true" size={18} weight="bold" />}>
      New plan
    </Button>
  );
  const header = (
    <PageHeader
      title="Plans"
      description="The plans you write for your athletes. A draft is seen only by you until you assign it."
      actions={newPlan}
    />
  );

  if (list.loading) {
    return (
      <Stack gap="lg">
        {header}
        <LoadingState label="Loading your plans" />
      </Stack>
    );
  }
  if (list.error || !list.data) {
    return (
      <Stack gap="lg">
        {header}
        <ErrorState message="Your plans could not be loaded. Check your connection and try again." onRetry={list.reload} />
      </Stack>
    );
  }

  const built = buildPlanList(list.data.drafts, list.data.assigned);
  const nothingYet = built.drafts.length === 0 && built.assigned.every((group) => group.plans.length === 0);
  if (nothingYet) {
    return (
      <Stack gap="lg">
        {header}
        <EmptyState
          icon={<icons.plan size={40} weight="duotone" />}
          title="No plans yet"
          description="A plan is a set of workouts with dates: what the athlete runs, and on which day. Write one here, then assign it to an athlete, and each workout appears in their week. Start with a new plan."
          action={newPlan}
        />
      </Stack>
    );
  }

  async function assign(planId: string, athleteId: string) {
    const athlete = athletes.find((a) => a.athleteId === athleteId);
    const draft = built.drafts.find((row) => row.planId === planId);
    if (!athlete || !draft) return;
    setAssigningId(planId);
    setAssignError(null);
    setNotice(null);
    try {
      const result = await ports.authoring.assign(planId, athleteId);
      setNotice(assignedNotice({ athleteName: athlete.displayName, workoutCount: result.workoutCount }));
      list.reload();
    } catch {
      setAssignError(`${draft.name} was not assigned. Check your connection and try again.`);
    } finally {
      setAssigningId(null);
    }
  }

  async function removeFromAthlete(planId: string, athleteId: string) {
    const group = built.assigned.find((g) => g.athleteId === athleteId);
    const row = group?.plans.find((p) => p.planId === planId);
    if (!group || !row) return;
    setChanging(true);
    setNotice(null);
    setAssignError(null);
    try {
      const result = await ports.authoring.removeAssigned(athleteId, planId);
      setNotice(removedNotice({ athleteName: group.displayName, planName: row.name, workoutCount: result.workoutCount, clearedRunCount: result.clearedRunCount }));
      list.reload();
    } catch {
      setAssignError(`${row.name} was not removed from ${group.displayName}. Check your connection and try again.`);
    } finally {
      setChanging(false);
    }
  }

  async function deleteDraftRow(planId: string) {
    const draft = built.drafts.find((row) => row.planId === planId);
    if (!draft) return;
    setChanging(true);
    setNotice(null);
    setAssignError(null);
    try {
      await ports.authoring.deleteDraft(planId);
      setNotice(`${draft.name} was deleted. No athlete saw it.`);
      list.reload();
    } catch {
      setAssignError(`${draft.name} was not deleted. Check your connection and try again.`);
    } finally {
      setChanging(false);
    }
  }

  return (
    <Stack gap="xl">
      {header}

      {notice ? (
        <Alert color="success" variant="light" role="status" withCloseButton onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}
      {assignError ? (
        <Alert color="error" variant="light" role="alert" withCloseButton onClose={() => setAssignError(null)}>
          {assignError}
        </Alert>
      ) : null}

      <Stack component="section" gap="md" aria-labelledby="drafts-heading">
        <Title order={2} size="h3" id="drafts-heading">
          Drafts
        </Title>
        {built.drafts.length === 0 ? (
          <Text c="dimmed">No drafts. Start a new plan to write one.</Text>
        ) : (
          built.drafts.map((row) => (
            <DraftRow
              key={row.planId}
              row={row}
              athletes={athletes}
              editHref={editHref(row.planId)}
              disabled={assigningId !== null || changing}
              assigning={assigningId === row.planId}
              onAssign={(athleteId) => void assign(row.planId, athleteId)}
              onDelete={() => void deleteDraftRow(row.planId)}
            />
          ))
        )}
      </Stack>

      <Stack component="section" gap="md" aria-labelledby="assigned-heading">
        <Title order={2} size="h3" id="assigned-heading">
          Assigned plans
        </Title>
        {built.assigned.map((group) => (
          <Stack key={group.athleteId} component="section" gap="xs" aria-labelledby={`athlete-${group.athleteId}`}>
            <Title order={3} size="h4" id={`athlete-${group.athleteId}`}>
              {group.displayName}
            </Title>
            {group.plans.length === 0 ? (
              <Text size="sm" c="dimmed">
                No plans assigned to {group.displayName} yet.
              </Text>
            ) : (
              <Stack component="ul" gap={4} style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {group.plans.map((plan) => {
                  const copy = removeConfirmation({ athleteName: group.displayName, planName: plan.name, workoutCount: plan.workoutCount });
                  return (
                    <Stack component="li" key={plan.planId} gap={4} style={{ listStyle: "none" }}>
                      <Text size="sm">
                        <Text component="span" fw={600}>
                          {plan.name}
                        </Text>
                        , {plan.dates}
                      </Text>
                      <ReviewedAction
                        openLabel={`Remove ${plan.name} from ${group.displayName}`}
                        title={copy.title}
                        body={copy.body}
                        confirmLabel={copy.confirmLabel}
                        onConfirm={() => void removeFromAthlete(plan.planId, plan.athleteId)}
                        disabled={changing || assigningId !== null}
                      />
                    </Stack>
                  );
                })}
              </Stack>
            )}
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
