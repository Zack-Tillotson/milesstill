"use client";

import { useEffect, useState } from "react";
import { Alert, Anchor, Button, Container, Stack, Text, Title } from "@mantine/core";
import { EmptyState, ErrorState, LoadingState } from "@milestill/core";
import { useCoachingPorts } from "../../CoachingProvider";
import { formatInstant } from "../../format";
import type { AcceptedInvitation, InvitationPreview } from "../../ports";
import { previewState, type PreviewState } from "../../model/invitations";
import { useLive, type Loadable } from "../../hooks";

export type InviteAcceptViewProps = {
  /** The UUID from `?i=`. Undefined when the link has no invitation in it. */
  invitationId?: string;
  /** Whether the visitor is signed in. Signed-out visitors are asked to sign in first. */
  signedIn: boolean;
  onSignIn: () => void;
  /** Where the app is, for the link after a successful accept. */
  appHref: string;
};

type Preview = InvitationPreview & { state: PreviewState };

// Reads the invitation once for this id. Retry runs the read again.
function usePreview(invitationId: string | undefined, attempt: number): Loadable<Preview | null> {
  const ports = useCoachingPorts();
  const [state, setState] = useState<Loadable<Preview | null>>({ status: "loading" });
  useEffect(() => {
    if (!invitationId) return;
    let active = true;
    setState({ status: "loading" });
    ports.invitations
      .preview(invitationId)
      .then((preview) => {
        if (!active) return;
        setState({
          status: "ready",
          value: preview ? { ...preview, state: previewState(preview, Date.now()) } : null,
        });
      })
      .catch((error: Error) => {
        if (active) setState({ status: "error", message: error.message });
      });
    return () => {
      active = false;
    };
  }, [ports, invitationId, attempt]);
  return invitationId ? state : { status: "ready", value: null };
}

export function InviteAcceptView({ invitationId, signedIn, onSignIn, appHref }: InviteAcceptViewProps) {
  const ports = useCoachingPorts();
  const [attempt, setAttempt] = useState(0);
  const preview = usePreview(invitationId, attempt);
  const [accepting, setAccepting] = useState(false);
  const [joined, setJoined] = useState<AcceptedInvitation | null>(null);
  const [acceptError, setAcceptError] = useState<string | null>(null);

  if (!invitationId) {
    return (
      <Container size="xs" py="xl">
        <EmptyState title="This invitation link is incomplete" description="Ask your coach to send the invitation link again." />
      </Container>
    );
  }

  if (preview.status === "loading") {
    return (
      <Container size="xs" py="xl">
        <LoadingState label="Checking the invitation" />
      </Container>
    );
  }

  if (preview.status === "error") {
    return (
      <Container size="xs" py="xl">
        <ErrorState
          title="We could not check this invitation"
          message="Check your connection, then try again."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </Container>
    );
  }

  if (preview.value === null) {
    return (
      <Container size="xs" py="xl">
        <EmptyState
          title="We could not find this invitation"
          description="Check the link, or ask your coach for a new one."
        />
      </Container>
    );
  }

  const info = preview.value;

  if (joined) {
    return (
      <Container size="xs" py="xl">
        <Stack gap="md">
          <Alert color="success" variant="light" title={`You have joined ${joined.coachDisplayName}`}>
            Your coach can now see your runs and plan. You can open the app to see this week.
          </Alert>
          <Button component="a" href={appHref} size="md" fullWidth>
            Open the app
          </Button>
        </Stack>
      </Container>
    );
  }

  async function accept() {
    if (!invitationId) return;
    setAccepting(true);
    setAcceptError(null);
    try {
      setJoined(await ports.invitations.accept(invitationId));
    } catch {
      setAcceptError("We could not add you to this coach. Ask your coach for a new invitation, or try again.");
    } finally {
      setAccepting(false);
    }
  }

  return (
    <Container size="xs" py="xl">
      <Stack gap="md">
        <Title order={1}>Invitation from {info.coachDisplayName}</Title>
        {info.athleteLabel ? <Text c="dimmed">This invitation was made for {info.athleteLabel}.</Text> : null}

        {info.state === "valid" ? (
          <>
            <Text>
              This invitation can be used once, until {formatInstant(info.expiresAt)}. Accepting it links your account to{" "}
              {info.coachDisplayName}.
            </Text>
            {!signedIn ? (
              <>
                <Text size="sm" c="dimmed">Sign in with the Google account you want to train with.</Text>
                <Button size="md" variant="default" onClick={onSignIn} fullWidth>
                  Continue with Google to accept
                </Button>
              </>
            ) : (
              <>
                {acceptError ? (
                  <Alert color="error" variant="light" title="Not accepted">
                    {acceptError}
                  </Alert>
                ) : null}
                <Button size="md" onClick={() => void accept()} loading={accepting} fullWidth>
                  {`Accept and join ${info.coachDisplayName}`}
                </Button>
              </>
            )}
          </>
        ) : null}

        {info.state === "expired" ? (
          <Alert color="warning" variant="light" title="This invitation has expired">
            Invitations are valid for one day. Ask your coach for a new one.
          </Alert>
        ) : null}

        {info.state === "revoked" ? (
          <Alert color="warning" variant="light" title="This invitation was cancelled">
            Ask your coach for a new invitation.
          </Alert>
        ) : null}

        {info.state === "accepted" ? (
          <Alert color="info" variant="light" title="This invitation has already been used">
            {signedIn ? (
              <>
                If you have already joined, <Anchor href={appHref}>open the app</Anchor>.
              </>
            ) : (
              "Ask your coach for a new invitation."
            )}
          </Alert>
        ) : null}
      </Stack>
    </Container>
  );
}
