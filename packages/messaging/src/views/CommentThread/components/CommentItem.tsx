"use client";

import { Stack, Text } from "@mantine/core";
import { AttachmentGallery } from "@milesstill/media";
import type { LogComment } from "../../../model/records";
import { isoTime, stampText } from "../../../model/days";

type Props = {
  comment: LogComment;
  today: string;
  /** The athlete whose run it is. The photos are opened on their behalf, so the reader is checked against them. */
  athleteId: string;
};

// One comment: who wrote it and when, then the text. Compact, for a log page or an athlete page.
export function CommentItem({ comment, today, athleteId }: Props) {
  return (
    <Stack gap={2}>
      <Text size="sm" fw={600}>
        {comment.authorDisplayName}{" "}
        <Text component="time" dateTime={isoTime(comment.createdAt)} size="xs" c="dimmed" fw={400}>
          {stampText(comment.createdAt, today)}
        </Text>
      </Text>
      {comment.text ? (
        <Text size="sm" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {comment.text}
        </Text>
      ) : null}
      {comment.attachments && comment.attachments.length > 0 ? <AttachmentGallery athleteId={athleteId} attachments={comment.attachments} /> : null}
    </Stack>
  );
}
