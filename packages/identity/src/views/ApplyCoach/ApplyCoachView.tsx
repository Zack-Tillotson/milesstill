"use client";

import { useState, type FormEvent } from "react";
import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { ErrorState, LoadingState, Num, PageHeader, StatusBadge, icons } from "@milesstill/core";
import { useLoad } from "../../hooks/useLoad";
import { useIdentityPorts } from "../../IdentityProvider";
import { applicationStatusLabel, applicationStatusTone } from "../../model/labels";
import { formatShortDate } from "../../model/format";
import type { CoachApplication } from "../../model/records";
import { REASON_MAX, validateReason } from "../../model/validation";
import { useSession } from "../../session";

// Apply to coach (FR-012). Shows the state of an application that already exists, or the form to send one.
export function ApplyCoachView() {
  const { uid } = useSession();
  const ports = useIdentityPorts();
  const current = useLoad(() => ports.applications.get(uid), [ports, uid]);

  const [reason, setReason] = useState("");
  const [showProblem, setShowProblem] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  const problem = validateReason(reason);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowProblem(true);
    if (problem) return;
    setSending(true);
    setSendFailed(false);
    try {
      await ports.applications.submit({ reason: reason.trim() });
      setReason("");
      setShowProblem(false);
      current.reload();
    } catch {
      setSendFailed(true);
    } finally {
      setSending(false);
    }
  }

  if (current.loading) return <LoadingState label="Loading your application" />;
  if (current.error) return <ErrorState message="Your application could not be loaded." onRetry={current.reload} />;

  const application = current.data ?? null;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Become a coach"
        description="Coaches write plans and follow their athletes' runs. An admin reviews every application."
      />
      {application ? (
        <ApplicationState application={application} />
      ) : (
        <form onSubmit={send} noValidate>
          <Stack gap="md">
            <Textarea
              label="Why do you want to coach?"
              description="Between 1 and 1,000 characters. Your name and email come from your account."
              autosize
              minRows={5}
              maxRows={12}
              value={reason}
              onChange={(event) => setReason(event.currentTarget.value)}
              error={showProblem ? problem : undefined}
              disabled={sending}
            />
            <Text size="sm" c="dimmed" ta="right">
              <Num>{reason.trim().length.toLocaleString("en-GB")}</Num> of {REASON_MAX.toLocaleString("en-GB")} characters
            </Text>
            {sendFailed ? (
              <ErrorState message="Your application could not be sent. Check your connection and try again." />
            ) : null}
            <Group>
              <Button type="submit" loading={sending} leftSection={<icons.coach size={18} weight="duotone" />}>
                Send application
              </Button>
            </Group>
          </Stack>
        </form>
      )}
    </Stack>
  );
}

function ApplicationState({ application }: { application: CoachApplication }) {
  const { status } = application;
  const decided = application.decidedAt !== undefined ? formatShortDate(application.decidedAt) : null;

  let message: string;
  if (status === "pending") {
    message = `Sent on ${formatShortDate(application.createdAt)}. An admin will review it. Nothing more is needed from you.`;
  } else if (status === "approved") {
    message = `Approved${decided ? ` on ${decided}` : ""}. Your account now has the coach role.`;
  } else {
    message = `Not approved${decided ? ` on ${decided}` : ""}. Decisions are final, so there is nothing more to do here.`;
  }

  return (
    <Stack gap="sm">
      <Group gap="sm">
        <StatusBadge status={applicationStatusTone(status)}>{applicationStatusLabel(status)}</StatusBadge>
      </Group>
      <Text>{message}</Text>
    </Stack>
  );
}
