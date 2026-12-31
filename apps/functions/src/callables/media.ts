// Media callables (contract: packages/media/src/contracts.ts).
import { MAX_URLS_PER_CALL, SIGNED_URL_LIFETIME_MS, type AttachmentUrl, type MediaCallables } from "@milesstill/media/contracts";
import { parseAttachmentPath } from "@milesstill/media/model";
import { relationshipPath } from "@milesstill/firebase/paths";
/** The coaching relationship, read from the database. Removed with the coach access in the owner switch. */
type Relationship = { status: string; athleteDisplayName?: string };
import { callableDefiner } from "../lib/callable";
import type { Deps } from "../lib/deps";
import { invalidArgument, permissionDenied } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<MediaCallables>();

/**
 * Whose photos the caller may open on this athlete's records.
 *
 * The athlete: their own, and those of any coach they have had (a coach's comment photos stay readable after coaching ends).
 * A coach: the athlete's, and their own, but only while the relationship is active.
 */
async function readableAuthors(deps: Pick<Deps, "db">, callerUid: string, athleteId: string, authors: string[]): Promise<Set<string>> {
  const allowed = new Set<string>();
  if (callerUid === athleteId) {
    allowed.add(athleteId);
    for (const author of authors) {
      if (author === athleteId) continue;
      const link = (await deps.db.ref(relationshipPath(author, athleteId)).get()).val() as Relationship | null;
      if (link) allowed.add(author);
    }
    return allowed;
  }
  const link = (await deps.db.ref(relationshipPath(callerUid, athleteId)).get()).val() as Relationship | null;
  if (!link || link.status !== "active") throw permissionDenied("This athlete is not on your roster.");
  allowed.add(athleteId);
  allowed.add(callerUid);
  return allowed;
}

export const getAttachmentUrls = define("getAttachmentUrls", {
  access: access.getAttachmentUrls,
  parse: (data) => {
    const input = v.requireObject(data);
    const athleteId = v.requireId(input, "athleteId");
    const paths = input.paths;
    if (!Array.isArray(paths) || paths.length === 0 || paths.length > MAX_URLS_PER_CALL) {
      throw invalidArgument(`paths must list 1 to ${MAX_URLS_PER_CALL} photos.`);
    }
    for (const path of paths) {
      if (typeof path !== "string" || !parseAttachmentPath(path)) throw invalidArgument("A path is not a photo path.");
    }
    return { athleteId, paths: [...new Set(paths as string[])] };
  },
  run: async ({ athleteId, paths }, caller, deps) => {
    const callerUid = caller.uid as string;
    const authors = [...new Set(paths.map((path) => parseAttachmentPath(path)!.authorUid))];
    const allowed = await readableAuthors(deps, callerUid, athleteId, authors);
    // One refusal for all: it must not say which photo exists, or whose it is.
    if (!authors.every((author) => allowed.has(author))) throw permissionDenied("You cannot open one of these photos.");

    const expiresAt = deps.now() + SIGNED_URL_LIFETIME_MS;
    const urls: Record<string, AttachmentUrl> = {};
    await Promise.all(
      paths.map(async (path) => {
        urls[path] = { url: await deps.storage.signedReadUrl(path, expiresAt), expiresAt };
      }),
    );
    return { urls };
  },
});
