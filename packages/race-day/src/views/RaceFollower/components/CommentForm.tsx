"use client";

import { useState, type FormEvent } from "react";
import { Alert, Box, Button, Group, Stack, Text, Textarea, TextInput, Title } from "@mantine/core";
import { followerErrorMessage, validateCommentDraft, type CommentErrors } from "../../../model/followerForm";
import { RaceFollowerError } from "../../../model/errors";
import { MAX_AUTHOR_NAME_LENGTH, MAX_RACE_COMMENT_LENGTH } from "../../../model/records";
import { useRaceFollowerPort } from "../../../RaceDayProvider";

type Props = {
  linkId: string;
  /** A comment posted. The page reloads so the comment shows. */
  onPosted: () => void;
  /** The link stopped working while the follower was writing. */
  onGone: () => void;
};

type Notice = { tone: "success" | "warning" | "error"; message: string };

// A named comment on a live race (OQ-23). Name and text are checked here, and again by the function.
export function CommentForm({ linkId, onPosted, onGone }: Props) {
  const follower = useRaceFollowerPort();
  const [authorName, setAuthorName] = useState("");
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<CommentErrors>({});
  const [posting, setPosting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = validateCommentDraft({ authorName, text });
    if (!check.ok) {
      setErrors(check.errors);
      setNotice(null);
      return;
    }
    setErrors({});
    setPosting(true);
    setNotice(null);
    try {
      await follower.postComment({ linkId, ...check.value });
      setText("");
      setNotice({ tone: "success", message: "Your comment is up." });
      onPosted();
    } catch (error) {
      const code = error instanceof RaceFollowerError ? error.code : "unavailable";
      if (code === "not-found") {
        onGone();
      } else {
        const tone = code === "rate-limited" || code === "comments-off" ? "warning" : "error";
        setNotice({ tone, message: followerErrorMessage(code) });
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="sm">
        <Title order={3} size="h4">
          Leave a comment
        </Title>
        <TextInput
          label="Your name"
          description={`Up to ${MAX_AUTHOR_NAME_LENGTH} characters. Your name shows beside your comment.`}
          autoComplete="name"
          value={authorName}
          onChange={(e) => setAuthorName(e.currentTarget.value)}
          error={errors.authorName}
          required
        />
        <Textarea
          label="Comment"
          description={`${text.length} of ${MAX_RACE_COMMENT_LENGTH} characters`}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          error={errors.text}
          autosize
          minRows={3}
          required
        />
        {notice ? (
          <Box role={notice.tone === "success" ? "status" : "alert"}>
            <Alert color={notice.tone === "success" ? "success" : notice.tone} variant="light">
              {notice.message}
            </Alert>
          </Box>
        ) : null}
        <Group justify="flex-end">
          <Button type="submit" loading={posting}>
            Post comment
          </Button>
        </Group>
        <Text size="xs" c="dimmed">
          Comments are public and named. The athlete can hide any comment.
        </Text>
      </Stack>
    </form>
  );
}
