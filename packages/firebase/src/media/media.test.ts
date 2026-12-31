import { describe, expect, it } from "vitest";
import { mediaPortsOver, type MediaBackend } from "./index";
import { attachmentPath, isAttachment, type Attachment } from "@milesstill/media";

function fakeBackend(overrides: Partial<MediaBackend> = {}) {
  const puts: { path: string; size: number; contentType: string }[] = [];
  const deleted: string[] = [];
  const asked: { athleteId: string; paths: string[] }[] = [];
  const backend: MediaBackend = {
    async put(path, blob, contentType, onProgress) {
      puts.push({ path, size: blob.size, contentType });
      onProgress?.(1);
    },
    async delete(path) {
      deleted.push(path);
    },
    async signedUrls(athleteId, paths) {
      asked.push({ athleteId, paths });
      return Object.fromEntries(paths.map((p) => [p, { url: `https://signed.test/${p}`, expiresAt: 1000 }]));
    },
    ...overrides,
  };
  return { backend, puts, deleted, asked };
}

const image = (size = 500) => ({ blob: new Blob([new Uint8Array(size)]), contentType: "image/jpeg" as const, width: 640, height: 480 });
const photo = (id: string): Attachment => ({ id, path: attachmentPath("ath1", id), contentType: "image/jpeg", bytes: 10, width: 1, height: 1 });

describe("mediaPortsOver", () => {
  it("uploads to photos/{uid}/{id} and describes the photo", async () => {
    const { backend, puts } = fakeBackend();
    const port = mediaPortsOver(backend, "ath1", () => "id-1");
    const attachment = await port.upload(image(), { alt: "My knee" });
    expect(puts).toEqual([{ path: "photos/ath1/id-1", size: 500, contentType: "image/jpeg" }]);
    expect(attachment).toEqual({ id: "id-1", path: "photos/ath1/id-1", contentType: "image/jpeg", bytes: 500, width: 640, height: 480, alt: "My knee" });
    expect(isAttachment(attachment)).toBe(true);
  });

  it("leaves alt out when there is none, and passes progress through", async () => {
    const { backend } = fakeBackend();
    const progress: number[] = [];
    const attachment = await mediaPortsOver(backend, "ath1", () => "id-2").upload(image(), { onProgress: (f) => progress.push(f) });
    expect(attachment).not.toHaveProperty("alt");
    expect(progress).toEqual([1]);
  });

  it("does not describe a photo that failed to upload", async () => {
    const { backend } = fakeBackend({ put: async () => Promise.reject(new Error("storage/unauthorized")) });
    await expect(mediaPortsOver(backend, "ath1").upload(image())).rejects.toThrow("storage/unauthorized");
  });

  it("asks for links by path for one athlete, and returns them by attachment id", async () => {
    const { backend, asked } = fakeBackend();
    const urls = await mediaPortsOver(backend, "visitor1").urls("ath1", [photo("a"), photo("b")]);
    expect(asked).toEqual([{ athleteId: "ath1", paths: ["photos/ath1/a", "photos/ath1/b"] }]);
    expect(Object.keys(urls)).toEqual(["a", "b"]);
    expect(urls.a).toEqual({ url: "https://signed.test/photos/ath1/a", expiresAt: 1000 });
  });

  it("splits a long list into calls of eight, and asks once for a photo listed twice", async () => {
    const { backend, asked } = fakeBackend();
    const many = Array.from({ length: 19 }, (_, i) => photo(`p${i}`));
    const urls = await mediaPortsOver(backend, "ath1").urls("ath1", [...many, many[0]]);
    expect(asked.map((c) => c.paths.length)).toEqual([8, 8, 3]);
    expect(Object.keys(urls)).toHaveLength(19);
  });

  it("ignores a link for a path it did not ask about", async () => {
    const { backend } = fakeBackend({ signedUrls: async () => ({ "photos/other/x": { url: "u", expiresAt: 1 } }) });
    expect(await mediaPortsOver(backend, "ath1").urls("ath1", [photo("a")])).toEqual({});
  });

  it("deletes the object at the photo's path", async () => {
    const { backend, deleted } = fakeBackend();
    await mediaPortsOver(backend, "ath1").remove(photo("a"));
    expect(deleted).toEqual(["photos/ath1/a"]);
  });
});
