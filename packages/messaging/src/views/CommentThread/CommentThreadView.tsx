"use client";

import { useState } from "react";
import { Stack, Text } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState } from "@milesstill/core";
import { AttachmentPicker } from "@milesstill/media";
import type { Attachment } from "@milesstill/media/model";
import { dateKeyOf } from "@milesstill/shared";
import { useMessagingPorts } from "../../MessagingProvider";
import { useLive } from "../../hooks/useLive";
import { MessageComposer } from "../../components/MessageComposer/MessageComposer";
import { checkComment, COMMENT_MAX_LENGTH, type LogComment } from "../../model";
import { CommentItem } from "./components/CommentItem";

type Props = {
  athleteId: string;
  logId: string;
  /** The name the viewer's comments carry, for example "Sam Rivera". */
  viewerName: string;
};

// Comments on one run log (FR-007). Used inside the log page and the coach's athlete page, so it is compact.
export function CommentThreadView({ athleteId, logId, viewerName }: Props) {
  const ports = useMessagingPorts();
  const comments = useLive<LogComment[]>(
    (onValue, onError) => ports.comments.subscribe(athleteId, logId, onValue, onError),
    [ports, athleteId, logId],
  );
  const [draft, setDraft] = useState("");
  const [photos, setPhotos] = useState<Attachment[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  async function send() {
    const checked = checkComment(draft, photos, COMMENT_MAX_LENGTH);
    if (!checked.ok) {
      setSendError(checked.reason === "empty" ? "Write a comment, or add a photo." : "That comment is too long to post.");
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      await ports.comments.add({ athleteId, logId, text: checked.text, authorDisplayName: viewerName, attachments: photos });
      setDraft("");
      setPhotos([]);
    } catch {
      setSendError("Your comment was not posted. Check your connection, then post it again.");
    } finally {
      setSending(false);
    }
  }

  const today = dateKeyOf(new Date());

  return (
    <Stack gap="sm" role="region" aria-label="Comments">
      <Text component="h2" size="sm" fw={600} m={0}>
        Comments
      </Text>

      {comments.status === "loading" ? <LoadingState label="Loading comments" /> : null}
      {comments.status === "error" ? (
        <ErrorState message="The comments could not be loaded." onRetry={comments.retry} />
      ) : null}
      {comments.status === "ready" && comments.value.length === 0 ? (
        <EmptyState title="No comments yet" description="Comments on this run appear here." />
      ) : null}
      {comments.status === "ready" && comments.value.length > 0 ? (
        <Stack gap="md" role="log" aria-label="Comments on this run" aria-live="polite">
          {[...comments.value]
            .sort((a, b) => a.createdAt - b.createdAt)
            .map((comment) => (
              <CommentItem key={comment.id} comment={comment} today={today} athleteId={athleteId} />
            ))}
        </Stack>
      ) : null}

      {sendError ? <ErrorState title="Comment not posted" message={sendError} onRetry={send} retryLabel="Post again" /> : null}

      <MessageComposer
        label="Add a comment"
        placeholder="Add a comment on this run"
        value={draft}
        onChange={setDraft}
        onSend={send}
        maxLength={COMMENT_MAX_LENGTH}
        sending={sending}
        sendLabel="Post"
        sendingLabel="Posting"
        hasAttachment={photos.length > 0}
        attachments={<AttachmentPicker athleteId={athleteId} value={photos} onChange={setPhotos} disabled={sending} label="Photos on this comment" />}
      />
    </Stack>
  );
}
