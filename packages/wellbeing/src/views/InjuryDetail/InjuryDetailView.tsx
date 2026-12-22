"use client";

import { useState } from "react";
import { Alert, Anchor, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, StatusBadge, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { AttachmentGallery } from "@milesstill/media";
import { useLive } from "../../hooks/useLive";
import { dayOf, historyOf, shortDate, TREND_LABELS, trendsByUpdate } from "../../model/injury";
import type { Injury, InjuryUpdate, UpdateKind } from "../../model/records";
import { useWellbeingPorts } from "../../WellbeingProvider";
import { SeverityBadge } from "../../components/SeverityBadge/SeverityBadge";
import { UpdateInjuryForm } from "./components/UpdateInjuryForm";

export type InjuryDetailViewProps = {
  injuryId: string;
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** A coach's view: the history, and no way to update or heal. */
  readOnly?: boolean;
  /** Goes back to the list. */
  onBack?: () => void;
};

const KIND_LABELS: Record<UpdateKind, string> = { reported: "Reported", update: "Update", healed: "Healed" };

// One injury and its history (FR-021): how it started, each update with its photos and whether it got better or worse, and the
// day it healed. The athlete adds updates and marks it healed. A coach reads the same history.
export function InjuryDetailView({ injuryId, athleteId: athleteIdProp, readOnly = false, onBack }: InjuryDetailViewProps) {
  const ports = useWellbeingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const injuries = useLive<Injury[]>((onData, onError) => ports.injuries.subscribe(athleteId, onData, onError), `injuries|${athleteId}`);
  const updates = useLive<InjuryUpdate[]>(
    (onData, onError) => ports.injuries.subscribeUpdates(athleteId, injuryId, onData, onError),
    `injury-updates|${athleteId}|${injuryId}`,
  );
  const [healing, setHealing] = useState(false);
  const [healError, setHealError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Wrapped, so it is a link the width of its words, not a button stretched across the page.
  const back = onBack ? (
    <div>
      <Anchor component="button" type="button" size="sm" onClick={onBack}>
        All injuries
      </Anchor>
    </div>
  ) : null;

  if (injuries.loading || updates.loading) return <LoadingState label="Loading the injury" />;
  if (injuries.error || updates.error) {
    return (
      <ErrorState
        message="The injury could not be loaded. Check your connection and try again."
        onRetry={() => {
          injuries.retry();
          updates.retry();
        }}
      />
    );
  }

  const injury = (injuries.data ?? []).find((candidate) => candidate.id === injuryId);
  if (!injury) {
    return (
      <EmptyState icon={<icons.heartRate size={40} weight="duotone" />} title="This injury was not found" description="It may have been removed, or the link is out of date." action={back} />
    );
  }

  const history = historyOf(updates.data ?? []);
  const trends = trendsByUpdate(updates.data ?? []);
  const isOpen = injury.status === "open";

  async function heal() {
    setHealing(true);
    setHealError(null);
    try {
      await ports.injuries.markHealed(injuryId, {});
    } catch {
      setHealError("The injury could not be marked as healed. Check your connection and try again.");
    } finally {
      setHealing(false);
    }
  }

  return (
    <Stack gap="lg" component="section" aria-labelledby="injury-heading">
      {back}
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Stack gap={2} style={{ minWidth: 0 }}>
          <Title order={2} size="h3" id="injury-heading">
            {injury.title}
          </Title>
          <Text size="sm" c="dimmed">
            Since {shortDate(injury.startedOn)}
            {isOpen ? "." : `. Healed ${shortDate(dayOf(injury.healedAt ?? injury.updatedAt))}.`}
          </Text>
        </Stack>
        <div style={{ flexShrink: 0 }}>{isOpen ? <SeverityBadge severity={injury.severity} /> : <StatusBadge status="success">Healed</StatusBadge>}</div>
      </Group>

      {isOpen && !readOnly ? (
        <Paper withBorder p="md" radius="md">
          <Stack gap="md">
            <Title order={3} size="h4">
              Update this injury
            </Title>
            {saved ? (
              <Alert role="status" variant="light" color="success" title="Update added">
                Your coach can see it.
              </Alert>
            ) : null}
            <UpdateInjuryForm athleteId={athleteId} injury={injury} injuries={ports.injuries} onSaved={() => setSaved(true)} />
          </Stack>
        </Paper>
      ) : null}

      <Stack gap="sm" component="section" aria-labelledby="history-heading">
        <Title order={3} size="h4" id="history-heading">
          History
        </Title>
        <Stack gap="sm" component="ol" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {history.map((update) => {
            const trend = trends.get(update.id);
            return (
              <li key={update.id}>
                <Paper withBorder p="md" radius="md">
                  <Stack gap="xs">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Text fw={600}>
                        {KIND_LABELS[update.kind]}, {shortDate(dayOf(update.createdAt))}
                      </Text>
                      {update.kind === "healed" ? <StatusBadge status="success">Healed</StatusBadge> : <SeverityBadge severity={update.severity} />}
                    </Group>
                    {trend ? (
                      <Text size="sm" c="dimmed">
                        {TREND_LABELS[trend]}
                      </Text>
                    ) : null}
                    {update.note ? (
                      <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                        {update.note}
                      </Text>
                    ) : null}
                    {update.attachments.length > 0 ? <AttachmentGallery athleteId={athleteId} attachments={update.attachments} /> : null}
                  </Stack>
                </Paper>
              </li>
            );
          })}
        </Stack>
      </Stack>

      {isOpen && !readOnly ? (
        <Stack gap="xs" align="flex-start">
          <Text size="sm" c="dimmed">
            Healed? It moves to your past injuries, and your coach can still read its history.
          </Text>
          {healError ? (
            <Alert color="error" variant="light" role="alert">
              {healError}
            </Alert>
          ) : null}
          <ConfirmButton label="Mark as healed" confirmLabel="Press again to confirm" color="success" variant="light" loading={healing} onConfirm={() => void heal()} />
        </Stack>
      ) : null}
    </Stack>
  );
}
