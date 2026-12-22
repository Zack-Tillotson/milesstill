"use client";

import { useState } from "react";
import { Button, Group, Paper, Stack, Switch, Text, Title } from "@mantine/core";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, StatusBadge } from "@milesstill/core";
import { formatLocalDateTime } from "../../../model/dates";
import { ownerComments } from "../../../model/eventList";
import type { RaceComment } from "../../../model/records";
import { useRaceDayPorts } from "../../../RaceDayProvider";
import { useLive } from "../hooks/useLive";

type Props = {
  eventId: string;
  commentsEnabled: boolean;
  onCommentsChanged: (commentsEnabled: boolean) => void;
};

// Follower comments, live, with hide and show (OQ-23). Hidden comments are kept here, and are not shown to followers.
export function CommentModeration({ eventId, commentsEnabled, onCommentsChanged }: Props) {
  const { events } = useRaceDayPorts();
  const comments = useLive<RaceComment[]>((onValue, onError) => events.subscribeComments(eventId, onValue, onError), eventId);
  const [switching, setSwitching] = useState(false);
  const [changing, setChanging] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function toggleCommenting(enabled: boolean) {
    setSwitching(true);
    setProblem(null);
    try {
      const result = await events.setCommenting(eventId, enabled);
      onCommentsChanged(result.commentsEnabled);
    } catch {
      setProblem("Commenting could not be changed. Try again.");
    } finally {
      setSwitching(false);
    }
  }

  async function setVisibility(comment: RaceComment, status: "visible" | "hidden") {
    setChanging(comment.id);
    setProblem(null);
    try {
      await events.hideComment(eventId, comment.id, status);
    } catch {
      setProblem("That comment could not be changed. Try again.");
    } finally {
      setChanging(null);
    }
  }

  const list = comments.value === undefined ? undefined : ownerComments(comments.value);

  return (
    <Stack gap="md">
      <Title order={2} size="h3">
        Comments
      </Title>
      <Switch
        label="Accept new comments"
        description="Takes effect straight away. The same setting is in the details above."
        checked={commentsEnabled}
        disabled={switching}
        onChange={(e) => toggleCommenting(e.currentTarget.checked)}
      />
      {problem ? <ErrorState title="Something did not change" message={problem} /> : null}
      {comments.error ? (
        <ErrorState message="The comments did not load. Try again." onRetry={comments.retry} />
      ) : list === undefined ? (
        <LoadingState label="Loading comments" />
      ) : list.length === 0 ? (
        <EmptyState title="No comments yet" description="Followers can comment while the link is on and comments are open." />
      ) : (
        <>
          <Text size="sm" c="dimmed">
            Hidden comments are not shown to followers.
          </Text>
          <Stack component="ul" gap="sm" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {list.map((comment) => (
              <Paper component="li" key={comment.id} withBorder p="sm" radius="md">
                <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                  <Stack gap={2} miw={0}>
                    <Group gap="xs">
                      <Text fw={600}>{comment.authorName}</Text>
                      <Text size="sm" c="dimmed">
                        {formatLocalDateTime(comment.createdAt)}
                      </Text>
                    </Group>
                    <Text>{comment.text}</Text>
                  </Stack>
                  {comment.status === "hidden" ? <StatusBadge status="warning">Hidden</StatusBadge> : null}
                </Group>
                <Group justify="flex-end" mt="sm">
                  {comment.status === "visible" ? (
                    <ConfirmButton
                      label="Hide comment"
                      confirmLabel="Yes, hide it"
                      color="warning"
                      variant="light"
                      loading={changing === comment.id}
                      disabled={changing !== null}
                      onConfirm={() => setVisibility(comment, "hidden")}
                    />
                  ) : (
                    <Button
                      variant="light"
                      loading={changing === comment.id}
                      disabled={changing !== null}
                      onClick={() => setVisibility(comment, "visible")}
                    >
                      Show again
                    </Button>
                  )}
                </Group>
              </Paper>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}
