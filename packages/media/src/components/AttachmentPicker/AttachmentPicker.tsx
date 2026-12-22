"use client";

import { useEffect, useRef, useState } from "react";
import { ActionIcon, Button, Group, Loader, Text } from "@mantine/core";
import { icons } from "@milesstill/core";
import { prepareImage } from "../../browser/prepareImage";
import { useAttachmentUrls } from "../../hooks/useAttachmentUrls";
import { useMediaPort } from "../../MediaProvider";
import { ATTACHMENT_LIMITS, attachmentLabel, slotsLeft, type Attachment } from "../../model/attachment";

type Props = {
  /** The athlete whose record the photos go on, so photos already saved can be shown. */
  athleteId: string;
  value: readonly Attachment[];
  onChange: (next: Attachment[]) => void;
  /** At most this many photos. Defaults to the limit for one item. */
  max?: number;
  disabled?: boolean;
  /** What the group is called to a screen reader. */
  label?: string;
};

const THUMB = 72;

// Adds photos to a note, a comment or an injury update. Each photo is checked, resized, and uploaded as it is picked, so
// saving the record only has to write their descriptions. A photo taken off again before saving is deleted.
export function AttachmentPicker({ athleteId, value, onChange, max = ATTACHMENT_LIMITS.maxPerItem, disabled = false, label = "Photos" }: Props) {
  const port = useMediaPort();
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(value);
  latest.current = value;
  // Photos picked in this session show from the device, not from a link. They are also the only ones this picker may delete.
  const previews = useRef(new Map<string, string>());
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { urls } = useAttachmentUrls(athleteId, value.filter((a) => !previews.current.has(a.id)));

  useEffect(() => {
    const held = previews.current;
    return () => held.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const room = slotsLeft(value.length + busy, max);

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const picked = Array.from(files).slice(0, room);
    if (files.length > picked.length) setError(`You can add up to ${max} photos.`);
    for (const file of picked) {
      setBusy((n) => n + 1);
      try {
        const prepared = await prepareImage(file);
        if (!prepared.ok) {
          setError(prepared.message);
          continue;
        }
        const attachment = await port.upload(prepared.image);
        previews.current.set(attachment.id, URL.createObjectURL(prepared.image.blob));
        onChange([...latest.current, attachment]);
      } catch {
        setError("A photo could not be sent. Check your connection and try again.");
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (input.current) input.current.value = "";
  }

  function remove(attachment: Attachment) {
    onChange(latest.current.filter((a) => a.id !== attachment.id));
    const preview = previews.current.get(attachment.id);
    if (preview) {
      URL.revokeObjectURL(preview);
      previews.current.delete(attachment.id);
      port.remove(attachment).catch(() => undefined);
    }
  }

  return (
    <div role="group" aria-label={label}>
      <Group gap="xs" align="flex-start">
        {value.map((attachment, index) => {
          const src = previews.current.get(attachment.id) ?? urls[attachment.id];
          const text = attachmentLabel(attachment, index, value.length);
          return (
            <div key={attachment.id} style={{ position: "relative", width: THUMB, height: THUMB }}>
              {src ? (
                <img src={src} alt={text} width={THUMB} height={THUMB} style={{ display: "block", width: THUMB, height: THUMB, objectFit: "cover", borderRadius: "var(--mantine-radius-md)", border: "1px solid var(--milesstill-rule)" }} />
              ) : (
                <div style={{ width: THUMB, height: THUMB, borderRadius: "var(--mantine-radius-md)", background: "var(--mantine-color-default-hover)" }} />
              )}
              <ActionIcon
                size="sm"
                radius="xl"
                variant="filled"
                color="dark"
                aria-label={`Remove ${text}`}
                disabled={disabled}
                onClick={() => remove(attachment)}
                style={{ position: "absolute", top: -6, right: -6 }}
              >
                <icons.close size={12} color="currentColor" aria-hidden="true" />
              </ActionIcon>
            </div>
          );
        })}
      </Group>
      <Group gap="sm" mt={value.length > 0 ? "sm" : 0}>
        <Button
          variant="default"
          leftSection={<icons.checkIn size={18} aria-hidden="true" />}
          onClick={() => input.current?.click()}
          disabled={disabled || room === 0}
          loading={busy > 0}
        >
          Add photos
        </Button>
        <Text size="sm" c="dimmed">
          {value.length} of {max}
        </Text>
        {busy > 0 ? (
          <Group gap={6} aria-live="polite">
            <Loader size="xs" />
            <Text size="sm" c="dimmed">
              Sending
            </Text>
          </Group>
        ) : null}
      </Group>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(event) => void addFiles(event.currentTarget.files)} />
      {error ? (
        <Text size="sm" c="error" mt="xs" role="alert">
          {error}
        </Text>
      ) : null}
    </div>
  );
}
