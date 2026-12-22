"use client";

import { useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState, StatusBadge, icons } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { useLive } from "../../hooks/useLive";
import { dayOf, healedInjuries, openInjuries, shortDate, TREND_LABELS } from "../../model/injury";
import type { Injury } from "../../model/records";
import { useWellbeingPorts } from "../../WellbeingProvider";
import { SeverityBadge } from "../../components/SeverityBadge/SeverityBadge";
import { ReportInjuryForm } from "./components/ReportInjuryForm";

export type InjuriesViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** A coach's view: the injuries, and no way to report or change them. */
  readOnly?: boolean;
  /** Opens one injury. The page decides what opening means: a section of its own, or a panel. */
  onSelect?: (injuryId: string) => void;
};

// The athlete's injuries (FR-021): the open ones, worst first, and a way to report a new one; and the ones that healed.
// A coach reads the same list, read only. An injury opens to its history, where it is updated and healed.
export function InjuriesView({ athleteId: athleteIdProp, readOnly = false, onSelect }: InjuriesViewProps) {
  const ports = useWellbeingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState<Injury | null>(null);
  const injuries = useLive<Injury[]>(
    (onData, onError) => ports.injuries.subscribe(athleteId, onData, onError),
    `injuries|${athleteId}`,
  );

  const list = injuries.data ?? [];
  const open = openInjuries(list);
  const healed = healedInjuries(list);

  return (
    <Stack gap="lg" component="section" aria-labelledby="injuries-heading">
      {/* Wraps, so on a narrow screen the button sits under the words and is never squeezed. */}
      <Group justify="space-between" align="flex-start" gap="md">
        <Stack gap={4} style={{ flex: "1 1 240px" }}>
          <Title order={2} size="h3" id="injuries-heading">
            Injuries
          </Title>
          <Text c="dimmed" size="sm">
            {readOnly ? "What the athlete has reported, and how it has changed." : "Report an injury, and update it as it changes. Your coach can see injuries and photos."}
          </Text>
        </Stack>
        {!readOnly && !reporting ? (
          <Button variant="default" style={{ flexShrink: 0 }} leftSection={<icons.add size={18} aria-hidden="true" />} onClick={() => { setReporting(true); setReported(null); }}>
            Report an injury
          </Button>
        ) : null}
      </Group>

      {reported ? (
        <Alert role="status" variant="light" color="success" title="Injury reported">
          {reported.title} is on your list, and your coach can see it.
        </Alert>
      ) : null}

      {reporting && !readOnly ? (
        <Paper withBorder p="md" radius="md">
          <ReportInjuryForm
            athleteId={athleteId}
            injuries={ports.injuries}
            onCancel={() => setReporting(false)}
            onReported={(injury) => {
              setReporting(false);
              setReported(injury);
            }}
          />
        </Paper>
      ) : null}

      {injuries.loading ? <LoadingState label="Loading injuries" /> : null}
      {injuries.error ? <ErrorState message="Injuries could not be loaded. Check your connection and try again." onRetry={injuries.retry} /> : null}

      {!injuries.loading && !injuries.error && list.length === 0 && !reporting ? (
        <EmptyState
          icon={<icons.heartRate size={40} weight="duotone" />}
          title="No injuries"
          description={readOnly ? "The athlete has not reported any." : "Nothing to report. If something starts to hurt, add it here."}
        />
      ) : null}

      {open.length > 0 ? (
        <Stack gap="sm" component="ul" aria-label="Open injuries" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {open.map((injury) => (
            <li key={injury.id}>
              <InjuryCard injury={injury} readOnly={readOnly} onSelect={onSelect} />
            </li>
          ))}
        </Stack>
      ) : null}

      {healed.length > 0 ? (
        <Stack gap="xs" component="section" aria-labelledby="healed-heading">
          <Title order={3} size="h4" id="healed-heading">
            Healed
          </Title>
          <Stack gap="xs" component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {healed.map((injury) => (
              <li key={injury.id}>
                <InjuryCard injury={injury} readOnly={readOnly} onSelect={onSelect} />
              </li>
            ))}
          </Stack>
        </Stack>
      ) : null}
    </Stack>
  );
}

function InjuryCard({ injury, readOnly, onSelect }: { injury: Injury; readOnly: boolean; onSelect?: (injuryId: string) => void }) {
  const isOpen = injury.status === "open";
  return (
    <Paper component="article" withBorder p="md" radius="md" aria-label={`${injury.title}, ${isOpen ? "open" : "healed"}`}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Stack gap={2} style={{ minWidth: 0 }}>
          <Text fw={700} component="h4" m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
            {injury.title}
          </Text>
          <Text size="sm" c="dimmed">
            Since {shortDate(injury.startedOn)}
            {isOpen
              ? `. Updated ${shortDate(dayOf(injury.updatedAt))}${injury.trend ? `, ${TREND_LABELS[injury.trend].toLowerCase()}` : ""}.`
              : `. Healed ${shortDate(dayOf(injury.healedAt ?? injury.updatedAt))}.`}
          </Text>
        </Stack>
        {/* The badge keeps its size: squeezed beside a long title, its words would be cut off. */}
        <div style={{ flexShrink: 0 }}>{isOpen ? <SeverityBadge severity={injury.severity} /> : <StatusBadge status="success">Healed</StatusBadge>}</div>
      </Group>
      {onSelect ? (
        <Group mt="sm">
          <Button variant="subtle" size="compact-sm" onClick={() => onSelect(injury.id)} aria-label={`Open ${injury.title}`}>
            {isOpen && !readOnly ? "Open and update" : "Open"}
          </Button>
        </Group>
      ) : null}
    </Paper>
  );
}
