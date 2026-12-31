// Media callables (contract: packages/media/src/contracts.ts).
import { MAX_URLS_PER_CALL, SIGNED_URL_LIFETIME_MS, type AttachmentUrl, type MediaCallables } from "@milesstill/media/contracts";
import { parseAttachmentPath } from "@milesstill/media/model";
import { callableDefiner } from "../lib/callable";
import { invalidArgument, permissionDenied } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<MediaCallables>();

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
    // The owner opens their own photos and nobody else's. One refusal for all: it must not say which photo exists, or whose it is.
    const ownPhotos = caller.uid === athleteId && paths.every((path) => parseAttachmentPath(path)!.authorUid === athleteId);
    if (!ownPhotos) throw permissionDenied("You cannot open one of these photos.");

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
