// What the media components need. packages/firebase implements this with Cloud Storage and a callable; memory/ implements it
// in memory for tests and Storybook. The signed-in user is the author of what they upload: the implementation knows who they
// are, so a view cannot upload as someone else.
import type { Attachment, AttachmentType } from "./model/attachment";
import type { AttachmentUrl } from "./contracts";

/** A photo ready to upload: already resized and re-encoded (see browser/prepareImage.ts). */
export type PreparedImage = {
  blob: Blob;
  contentType: AttachmentType;
  width: number;
  height: number;
};

export type MediaPort = {
  /** Uploads a prepared photo as the signed-in user, and returns its description to keep on a record. */
  upload(image: PreparedImage, options?: { alt?: string; onProgress?: (fraction: number) => void }): Promise<Attachment>;
  /**
   * Links to read photos. `athleteId` is the athlete whose notes, comments or injuries the photos are on: the function
   * checks that the caller is that athlete or their coach. Returns a link by attachment id.
   */
  urls(athleteId: string, attachments: readonly Attachment[]): Promise<Record<string, AttachmentUrl>>;
  /** Deletes a photo the signed-in user uploaded. Used when they take it off before saving. */
  remove(attachment: Attachment): Promise<void>;
};
