"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Card, Container, Fieldset, Group, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { CopyLinkField, ErrorState, LoadingState, PageHeader, icons } from "@milesstill/core";
import { useCoachingPorts } from "../../CoachingProvider";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  MAX_OFFERINGS,
  MAX_QUALIFICATIONS,
  OFFERING_DESCRIPTION_MAX,
  OFFERING_NAME_MAX,
  PHOTO_URL_MAX,
  PRICE_TEXT_MAX,
  QUALIFICATION_MAX,
  addQualification,
  draftFromProfile,
  emptyProfileDraft,
  hasProfileErrors,
  newOffering,
  nextOfferingId,
  profileFromDraft,
  removeQualification,
  validateProfileDraft,
  type ProfileDraft,
} from "../../model/profile";

export type CoachProfileEditorViewProps = {
  coachId: string;
  /** The public link for the coach's profile, with the app's origin. */
  profileUrlFor: (coachId: string) => string;
};

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready" };

export function CoachProfileEditorView({ coachId, profileUrlFor }: CoachProfileEditorViewProps) {
  const ports = useCoachingPorts();
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [draft, setDraft] = useState<ProfileDraft>(emptyProfileDraft());
  const [attempt, setAttempt] = useState(0);
  const [qualification, setQualification] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoad({ status: "loading" });
    ports.profiles
      .get(coachId)
      .then((profile) => {
        if (!active) return;
        setDraft(profile ? draftFromProfile(profile) : emptyProfileDraft());
        setLoad({ status: "ready" });
      })
      .catch((error: Error) => {
        if (active) setLoad({ status: "error", message: error.message });
      });
    return () => {
      active = false;
    };
  }, [ports, coachId, attempt]);

  if (load.status === "loading") return <Container size="sm" py="md"><LoadingState label="Loading your profile" /></Container>;
  if (load.status === "error") {
    return (
      <Container size="sm" py="md">
        <ErrorState message="We could not load your profile. Check your connection and try again." onRetry={() => setAttempt((n) => n + 1)} />
      </Container>
    );
  }

  const errors = validateProfileDraft(draft);
  const invalid = hasProfileErrors(errors);

  function update(patch: Partial<ProfileDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSaved(null);
  }

  async function save() {
    setSubmitted(true);
    setSaveError(null);
    if (invalid) return;
    setSaving(true);
    try {
      const now = Date.now();
      await ports.profiles.save(profileFromDraft(coachId, draft, now));
      setSaved(now);
    } catch {
      setSaveError("We could not save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container size="sm" py="md">
      <Stack gap="xl">
        <PageHeader
          title="Your profile"
          description="Athletes and people you invite can see this page. Pricing is shown for information only."
        />

        <Card withBorder padding="lg">
          <Stack gap="md">
            <Text fw={600} component="h2">Public link</Text>
            <CopyLinkField label="Profile link" value={profileUrlFor(coachId)} />
          </Stack>
        </Card>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
        <Stack gap="md">
          <TextInput
            label="Display name"
            value={draft.displayName}
            maxLength={DISPLAY_NAME_MAX}
            required
            onChange={(event) => update({ displayName: event.currentTarget.value })}
            error={submitted ? errors.displayName : undefined}
          />

          <Textarea
            label="About you"
            description="A few sentences on how you coach."
            value={draft.bio}
            autosize
            minRows={3}
            maxRows={10}
            maxLength={BIO_MAX}
            onChange={(event) => update({ bio: event.currentTarget.value })}
            error={submitted ? errors.bio : undefined}
          />

          <TextInput
            label="Photo web address (optional)"
            description="Paste a link to a photo that starts with https://. Uploading photos is not available yet."
            type="url"
            inputMode="url"
            value={draft.photoURL ?? ""}
            maxLength={PHOTO_URL_MAX}
            onChange={(event) => update({ photoURL: event.currentTarget.value })}
            error={submitted ? errors.photoURL : undefined}
          />

          <Fieldset legend="Qualifications" variant="unstyled" p={0}>
            <Stack gap="sm">
              {draft.qualifications.length > 0 ? (
                <Stack gap={6} component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {draft.qualifications.map((item, index) => (
                    <Group key={`${item}-${index}`} component="li" justify="space-between" wrap="nowrap" gap="sm">
                      <Text>{item}</Text>
                      <Button
                        variant="subtle"
                        size="xs"
                        color="gray"
                        aria-label={`Remove qualification ${item}`}
                        onClick={() => update({ qualifications: removeQualification(draft.qualifications, index) })}
                      >
                        Remove
                      </Button>
                    </Group>
                  ))}
                </Stack>
              ) : (
                <Text size="sm" c="dimmed">No qualifications added yet.</Text>
              )}
              <Group align="flex-end" wrap="nowrap" gap="sm">
                <TextInput
                  label="Add a qualification"
                  value={qualification}
                  maxLength={QUALIFICATION_MAX}
                  style={{ flex: 1, minWidth: 0 }}
                  onChange={(event) => setQualification(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      update({ qualifications: addQualification(draft.qualifications, qualification) });
                      setQualification("");
                    }
                  }}
                />
                <Button
                  variant="light"
                  disabled={draft.qualifications.length >= MAX_QUALIFICATIONS}
                  onClick={() => {
                    update({ qualifications: addQualification(draft.qualifications, qualification) });
                    setQualification("");
                  }}
                >
                  Add
                </Button>
              </Group>
              {submitted && errors.qualifications ? <Text size="sm" c="error">{errors.qualifications}</Text> : null}
            </Stack>
          </Fieldset>

          <Fieldset legend="Offerings" variant="unstyled" p={0}>
            <Stack gap="md">
              <Text size="sm" c="dimmed">
                Describe what you offer and what it costs. The price is text you write. Payment happens between you and the athlete.
              </Text>
              {draft.offerings.map((offering, index) => (
                <Card key={offering.id} withBorder padding="md">
                  <Stack gap="sm">
                    <Text fw={600} size="sm">Offering {index + 1}</Text>
                    <TextInput
                      label="Name"
                      value={offering.name}
                      maxLength={OFFERING_NAME_MAX}
                      onChange={(event) => update({ offerings: replaceAt(draft.offerings, index, { ...offering, name: event.currentTarget.value }) })}
                      error={submitted && offering.name.trim() === "" ? "Give this offering a name, or remove it." : undefined}
                    />
                    <Textarea
                      label="Description"
                      value={offering.description}
                      autosize
                      minRows={2}
                      maxLength={OFFERING_DESCRIPTION_MAX}
                      onChange={(event) => update({ offerings: replaceAt(draft.offerings, index, { ...offering, description: event.currentTarget.value }) })}
                    />
                    <TextInput
                      label="Price"
                      description='For example "$120 a month" or "Price on request".'
                      value={offering.priceText}
                      maxLength={PRICE_TEXT_MAX}
                      onChange={(event) => update({ offerings: replaceAt(draft.offerings, index, { ...offering, priceText: event.currentTarget.value }) })}
                    />
                    <Group>
                      <Button
                        variant="subtle"
                        color="gray"
                        size="xs"
                        onClick={() => update({ offerings: draft.offerings.filter((_, i) => i !== index) })}
                      >
                        Remove offering {index + 1}
                      </Button>
                    </Group>
                  </Stack>
                </Card>
              ))}
              <Group>
                <Button
                  variant="light"
                  disabled={draft.offerings.length >= MAX_OFFERINGS}
                  leftSection={<icons.add size={16} weight="duotone" />}
                  onClick={() => update({ offerings: [...draft.offerings, newOffering(nextOfferingId(draft.offerings))] })}
                >
                  Add offering
                </Button>
              </Group>
              {submitted && errors.offerings ? <Text size="sm" c="error">{errors.offerings}</Text> : null}
            </Stack>
          </Fieldset>

          {saveError ? (
            <Alert color="error" variant="light" title="Not saved">
              {saveError}
            </Alert>
          ) : null}
          {saved !== null ? (
            <Alert color="success" variant="light" role="status">
              Saved.
            </Alert>
          ) : null}

          <Group>
            <Button type="submit" loading={saving}>
              Save profile
            </Button>
          </Group>
        </Stack>
        </form>
      </Stack>
    </Container>
  );
}

function replaceAt<T>(list: readonly T[], index: number, value: T): T[] {
  return list.map((item, i) => (i === index ? value : item));
}
