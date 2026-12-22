"use client";

import { useState } from "react";
import { Button, Group, Modal, Skeleton, Text, UnstyledButton } from "@mantine/core";
import { attachmentLabel, type Attachment } from "../../model/attachment";
import { useAttachmentUrls } from "../../hooks/useAttachmentUrls";

type Props = {
  /** The athlete whose note, comment or injury the photos are on. The function checks the reader against this athlete. */
  athleteId: string;
  attachments: readonly Attachment[];
  /** The edge of a thumbnail, in pixels. */
  size?: number;
};

// Thumbnails of the photos on a record. A photo opens larger in a window, with arrows when there are several. The links are
// asked for when the thumbnails show, because they are private and expire.
export function AttachmentGallery({ athleteId, attachments, size = 96 }: Props) {
  const { urls, status, retry } = useAttachmentUrls(athleteId, attachments);
  const [open, setOpen] = useState<number | null>(null);
  if (attachments.length === 0) return null;

  const total = attachments.length;
  const current = open === null ? null : attachments[open];
  const step = (by: number) => setOpen((index) => (index === null ? null : (index + by + total) % total));

  return (
    <div>
      <Group gap="xs" role="list" aria-label={total === 1 ? "1 photo" : `${total} photos`}>
        {attachments.map((attachment, index) => {
          const label = attachmentLabel(attachment, index, total);
          const url = urls[attachment.id];
          return (
            <div key={attachment.id} role="listitem">
              {url ? (
                <UnstyledButton
                  onClick={() => setOpen(index)}
                  style={{ display: "block", width: size, height: size, overflow: "hidden", borderRadius: "var(--mantine-radius-md)", border: "1px solid var(--milesstill-rule)" }}
                >
                  <img src={url} alt={label} width={size} height={size} loading="lazy" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
                </UnstyledButton>
              ) : (
                <Skeleton width={size} height={size} animate={status === "loading"} aria-label={status === "error" ? undefined : "Loading photo"} />
              )}
            </div>
          );
        })}
      </Group>
      {status === "error" ? (
        <Group gap="xs" mt="xs" role="alert">
          <Text size="sm" c="error">
            The photos could not be loaded.
          </Text>
          <Button variant="subtle" size="compact-sm" onClick={retry}>
            Try again
          </Button>
        </Group>
      ) : null}
      <Modal
        opened={current !== null}
        onClose={() => setOpen(null)}
        title={current ? `${attachmentLabel(current, open ?? 0, total)}${total > 1 ? ` (${(open ?? 0) + 1} of ${total})` : ""}` : ""}
        size="lg"
        centered
      >
        {current && urls[current.id] ? (
          <img src={urls[current.id]} alt={attachmentLabel(current, open ?? 0, total)} style={{ display: "block", maxWidth: "100%", maxHeight: "70vh", margin: "0 auto" }} />
        ) : null}
        {total > 1 ? (
          <Group justify="space-between" mt="md">
            <Button variant="default" onClick={() => step(-1)}>
              Previous photo
            </Button>
            <Button variant="default" onClick={() => step(1)}>
              Next photo
            </Button>
          </Group>
        ) : null}
      </Modal>
    </div>
  );
}
