// Prepares a picked photo for upload, in the browser: checks it, resizes it so the longest side is 2048 px, and encodes it as a
// JPEG. Drawing it again on a canvas drops everything else in the file, including the camera's position (EXIF), which matters
// for a photo of an injury. A photo that is too large is encoded again at lower quality, then smaller, until it fits.
import { ATTACHMENT_LIMITS, checkFile, fitWithin } from "../model/attachment";
import type { PreparedImage } from "../ports";

export type PrepareResult = { ok: true; image: PreparedImage } | { ok: false; message: string };

/** The browser's part, so the rest can be tested. */
export type ImageEnv = {
  /** Reads the picture, with the camera's rotation applied. Rejects when the browser cannot decode the file. */
  decode(file: Blob): Promise<{ width: number; height: number }>;
  /** Draws the decoded picture at the given size on white and encodes it as a JPEG. Null when encoding fails. */
  encode(width: number, height: number, quality: number): Promise<Blob | null>;
};

const QUALITIES = [0.8, 0.6, 0.45];
const SHRINK = 0.75;
const MAX_ATTEMPTS = 6;

export async function prepareImage(file: File, env: ImageEnv = browserImageEnv(file)): Promise<PrepareResult> {
  const checked = checkFile(file);
  if (!checked.ok) return { ok: false, message: checked.message };

  let size: { width: number; height: number };
  try {
    size = await env.decode(file);
  } catch {
    return { ok: false, message: "That photo could not be opened. Try a JPEG or PNG." };
  }

  let { width, height } = fitWithin(size.width, size.height);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const quality = QUALITIES[Math.min(attempt, QUALITIES.length - 1)];
    const blob = await env.encode(width, height, quality);
    if (!blob) return { ok: false, message: "That photo could not be prepared." };
    if (blob.size <= ATTACHMENT_LIMITS.maxBytes) return { ok: true, image: { blob, contentType: "image/jpeg", width, height } };
    // Still too large at the lowest quality: make it smaller too.
    if (attempt >= QUALITIES.length - 1) {
      width = Math.max(1, Math.round(width * SHRINK));
      height = Math.max(1, Math.round(height * SHRINK));
    }
  }
  return { ok: false, message: "That photo is too large to send." };
}

/** The real browser: `createImageBitmap` and a canvas. */
export function browserImageEnv(file: Blob): ImageEnv {
  let bitmap: ImageBitmap | undefined;
  return {
    async decode(blob) {
      // "from-image" turns the picture upright, as the camera recorded it.
      bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return { width: bitmap.width, height: bitmap.height };
    },
    async encode(width, height, quality) {
      if (!bitmap) bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) return null;
      // A JPEG has no transparency, so a PNG with some would turn black. White is the safer background.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, width, height);
      return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    },
  };
}
