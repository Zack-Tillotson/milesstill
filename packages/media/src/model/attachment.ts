// A photo attached to a note, a comment or an injury update (D-116, D-117). Pure: no React, no I/O.
// The photo itself is an object in Cloud Storage. The record that holds it keeps only this description, never a link,
// because a link would outlive the right to see the photo. A reader asks a function for a short-lived link each time.

export const ATTACHMENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AttachmentType = (typeof ATTACHMENT_TYPES)[number];

/** The limits. They are generous on purpose: a phone photo is resized to fit, and four to an item is plenty. */
export const ATTACHMENT_LIMITS = {
  /** Photos on one note, comment or injury update. */
  maxPerItem: 4,
  /** The size of a photo after it has been resized. Storage refuses more. */
  maxBytes: 5 * 1024 * 1024,
  /** The size of the file the person picks, before it is resized. */
  maxInputBytes: 25 * 1024 * 1024,
  /** The longest side after resizing, in pixels. */
  maxEdge: 2048,
  maxAltLength: 200,
} as const;

export type Attachment = {
  /** Unique per photo. Also the last part of the path. */
  id: string;
  /** Where the object is in Storage: `photos/{authorUid}/{id}`. */
  path: string;
  contentType: AttachmentType;
  bytes: number;
  width: number;
  height: number;
  /** What the photo shows, if the person said. Screen readers read it. */
  alt?: string;
};

export const PHOTO_ROOT = "photos";
const SEGMENT = /^[A-Za-z0-9_-]{1,128}$/;

export function attachmentPath(authorUid: string, id: string): string {
  return `${PHOTO_ROOT}/${authorUid}/${id}`;
}

/** The author and the id in a Storage path, or null when it is not a photo path. */
export function parseAttachmentPath(path: string): { authorUid: string; id: string } | null {
  const parts = path.split("/");
  if (parts.length !== 3 || parts[0] !== PHOTO_ROOT) return null;
  const [, authorUid, id] = parts;
  return SEGMENT.test(authorUid) && SEGMENT.test(id) ? { authorUid, id } : null;
}

export function isAttachmentType(value: unknown): value is AttachmentType {
  return typeof value === "string" && (ATTACHMENT_TYPES as readonly string[]).includes(value);
}

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;

/** Whether a value has the shape of an attachment, and its path matches its id. */
export function isAttachment(value: unknown): value is Attachment {
  if (typeof value !== "object" || value === null) return false;
  const a = value as Record<string, unknown>;
  if (typeof a.id !== "string" || !SEGMENT.test(a.id) || typeof a.path !== "string") return false;
  if (parseAttachmentPath(a.path)?.id !== a.id) return false;
  if (!isAttachmentType(a.contentType) || !isCount(a.bytes) || !isCount(a.width) || !isCount(a.height)) return false;
  return a.alt === undefined || (typeof a.alt === "string" && a.alt.length <= ATTACHMENT_LIMITS.maxAltLength);
}

/** The words for a photo that has no description of its own: "Photo 2 of 3". */
export function attachmentLabel(attachment: Pick<Attachment, "alt">, index: number, total: number): string {
  const alt = attachment.alt?.trim();
  return alt ? alt : total > 1 ? `Photo ${index + 1} of ${total}` : "Photo";
}

export type FileCheck = { ok: true } | { ok: false; reason: "not-an-image" | "too-big"; message: string };

/** Whether a picked file can be prepared. The type is what the browser says, so it is a first check, not a guarantee. */
export function checkFile(file: { size: number; type: string }): FileCheck {
  if (!file.type.startsWith("image/")) return { ok: false, reason: "not-an-image", message: "That file is not a photo." };
  if (file.size > ATTACHMENT_LIMITS.maxInputBytes) {
    const mb = ATTACHMENT_LIMITS.maxInputBytes / (1024 * 1024);
    return { ok: false, reason: "too-big", message: `That photo is larger than ${mb} MB.` };
  }
  return { ok: true };
}

/** The size that fits a photo inside `maxEdge` on its longest side, keeping its shape. A small photo is not enlarged. */
export function fitWithin(width: number, height: number, maxEdge: number = ATTACHMENT_LIMITS.maxEdge): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** How many more photos an item can take. */
export function slotsLeft(count: number, max: number = ATTACHMENT_LIMITS.maxPerItem): number {
  return Math.max(0, max - count);
}

/**
 * The shape a record stores: a map by slot ("0" to "3"), each slot holding one attachment with its id. The database cannot
 * count children or check an array, so the slots are what keep a record to four photos: a fifth has nowhere to go.
 */
export type StoredAttachments = Record<string, Attachment>;

export function attachmentsToRecord(attachments: readonly Attachment[]): StoredAttachments {
  const record: StoredAttachments = {};
  attachments.forEach((attachment, slot) => {
    record[String(slot)] = attachment;
  });
  return record;
}

/** The attachments in a stored map, in slot order. Anything that is not a valid attachment is left out. */
export function attachmentsFromRecord(raw: unknown): Attachment[] {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return [];
  return Object.entries(raw as Record<string, unknown>)
    .filter(([slot]) => /^\d+$/.test(slot))
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, value]) => value)
    .filter(isAttachment);
}
