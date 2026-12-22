// In-memory media ports for tests, Storybook and the demo mode. Uploads are kept as `data:` links, and a photo that was never
// uploaded (a sample from a seed) is shown as a drawing. Calls resolve on the next tick, like a network call.
import { attachmentPath, type Attachment } from "../model/attachment";
import type { AttachmentUrl } from "../contracts";
import type { MediaPort } from "../ports";
import { sampleImageUrl } from "./samples";

export type MemoryMediaOptions = {
  /** Who the signed-in user is. Uploads go under their name. */
  uid?: string;
  /** "fail" makes every upload fail. "never" makes uploads wait for ever, to show the busy state. */
  uploads?: "ok" | "fail" | "never";
  /** "fail" makes every link request fail. "never" makes it wait for ever, to show the loading state. */
  urls?: "ok" | "fail" | "never";
};

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function toDataUrl(blob: Blob, contentType: string): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return `data:${contentType};base64,${btoa(binary)}`;
}

export function createMemoryMediaPorts(options: MemoryMediaOptions = {}): MediaPort & { uploaded(): Attachment[] } {
  const uid = options.uid ?? "athlete-alex";
  const stored = new Map<string, { attachment: Attachment; url: string }>();
  let counter = 0;

  return {
    async upload(image, uploadOptions) {
      await tick();
      if (options.uploads === "fail") throw new Error("The photo could not be sent.");
      if (options.uploads === "never") return new Promise<Attachment>(() => undefined);
      uploadOptions?.onProgress?.(0.5);
      const id = `upload-${++counter}`;
      const attachment: Attachment = {
        id,
        path: attachmentPath(uid, id),
        contentType: image.contentType,
        bytes: image.blob.size,
        width: image.width,
        height: image.height,
        ...(uploadOptions?.alt ? { alt: uploadOptions.alt } : {}),
      };
      stored.set(id, { attachment, url: await toDataUrl(image.blob, image.contentType) });
      uploadOptions?.onProgress?.(1);
      return attachment;
    },
    async urls(_athleteId, attachments) {
      await tick();
      if (options.urls === "fail") throw new Error("The photos could not be loaded.");
      if (options.urls === "never") return new Promise<Record<string, AttachmentUrl>>(() => undefined);
      const result: Record<string, AttachmentUrl> = {};
      attachments.forEach((attachment, index) => {
        result[attachment.id] = {
          url: stored.get(attachment.id)?.url ?? sampleImageUrl(index + Number(attachment.id.replace(/\D/g, "") || 0), attachment.width, attachment.height),
          expiresAt: Date.now() + 15 * 60 * 1000,
        };
      });
      return result;
    },
    async remove(attachment) {
      await tick();
      stored.delete(attachment.id);
    },
    uploaded: () => [...stored.values()].map((entry) => entry.attachment),
  };
}
