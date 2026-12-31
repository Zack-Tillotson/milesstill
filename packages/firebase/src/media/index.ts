// The media port over Cloud Storage and the getAttachmentUrls callable (D-117). Uploads go straight to Storage under the
// signed-in user's name, and the storage rules decide whether they are allowed. Reads never touch Storage directly: a function
// checks that the caller is the owner and returns a link that works for 15 minutes.
import { deleteObject, getStorage, ref, uploadBytesResumable } from "firebase/storage";
import { MAX_URLS_PER_CALL, attachmentPath, type AttachmentUrl, type MediaPort } from "@milesstill/media";
import type { DataDeps } from "../data";
import { callMedia } from "../callables";

/** The three things the port needs from the outside, so a test can stand in for Storage and the function. */
export type MediaBackend = {
  put(path: string, blob: Blob, contentType: string, onProgress?: (fraction: number) => void): Promise<void>;
  delete(path: string): Promise<void>;
  signedUrls(athleteId: string, paths: string[]): Promise<Record<string, AttachmentUrl>>;
};

function defaultId(): string {
  return crypto.randomUUID();
}

/** The media port over a backend, for the signed-in user `uid`. The app uses createMediaPorts; tests use this. */
export function mediaPortsOver(backend: MediaBackend, uid: string, newId: () => string = defaultId): MediaPort {
  return {
    async upload(image, options) {
      const id = newId();
      const path = attachmentPath(uid, id);
      await backend.put(path, image.blob, image.contentType, options?.onProgress);
      return {
        id,
        path,
        contentType: image.contentType,
        bytes: image.blob.size,
        width: image.width,
        height: image.height,
        ...(options?.alt ? { alt: options.alt } : {}),
      };
    },

    async urls(athleteId, attachments) {
      const byPath = new Map(attachments.map((attachment) => [attachment.path, attachment]));
      const found: Record<string, AttachmentUrl> = {};
      const paths = [...byPath.keys()];
      for (let i = 0; i < paths.length; i += MAX_URLS_PER_CALL) {
        const urls = await backend.signedUrls(athleteId, paths.slice(i, i + MAX_URLS_PER_CALL));
        for (const [path, link] of Object.entries(urls)) {
          const attachment = byPath.get(path);
          if (attachment) found[attachment.id] = link;
        }
      }
      return found;
    },

    async remove(attachment) {
      await backend.delete(attachment.path);
    },
  };
}

/** The real backend: Cloud Storage for the bytes, the callable for the links. */
export function storageBackend(deps: DataDeps): MediaBackend {
  const storage = getStorage(deps.app);
  return {
    put(path, blob, contentType, onProgress) {
      return new Promise<void>((resolve, reject) => {
        const task = uploadBytesResumable(ref(storage, path), blob, { contentType });
        task.on(
          "state_changed",
          (snapshot) => onProgress?.(snapshot.totalBytes > 0 ? snapshot.bytesTransferred / snapshot.totalBytes : 0),
          reject,
          () => resolve(),
        );
      });
    },
    delete: (path) => deleteObject(ref(storage, path)),
    async signedUrls(athleteId, paths) {
      const { urls } = await callMedia(deps.app, "getAttachmentUrls", { athleteId, paths });
      return urls;
    },
  };
}

/** The media port for the signed-in user. Mounted by apps/web (DataProviders). */
export function createMediaPorts(deps: DataDeps): MediaPort {
  return mediaPortsOver(storageBackend(deps), deps.uid);
}
