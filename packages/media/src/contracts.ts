// Callable contracts for media (apps/functions implements them, packages/firebase calls them).
import type { Attachment } from "./model/attachment";

/** A link a reader can open, and when it stops working (epoch milliseconds). */
export type AttachmentUrl = { url: string; expiresAt: number };

/** The most photos one call asks about. */
export const MAX_URLS_PER_CALL = 8;
/** How long a link works. Long enough to read a note, short enough that a revoked coach cannot keep it. */
export const SIGNED_URL_LIFETIME_MS = 15 * 60 * 1000;

export type MediaCallables = {
  /**
   * The athlete, or their active coach. Returns a short-lived link for each photo, by path. The photos must belong to the
   * athlete or to the athlete's coach (a coach's own comment photos). A path the caller may not read is an error.
   */
  getAttachmentUrls: {
    input: { athleteId: string; paths: string[] };
    output: { urls: Record<string, AttachmentUrl> };
  };
};

export const mediaCallableNames = ["getAttachmentUrls"] as const satisfies readonly (keyof MediaCallables)[];

/** The attachments' paths, for a call. */
export const pathsOf = (attachments: readonly Pick<Attachment, "path">[]): string[] => attachments.map((a) => a.path);
