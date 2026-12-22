import { describe, expect, it } from "vitest";
import { createMemoryMediaPorts } from "./createMemoryMediaPorts";
import { sampleAttachments } from "./samples";
import { isAttachment, parseAttachmentPath } from "../model/attachment";

const image = (size = 100) => ({ blob: new Blob([new Uint8Array(size)]), contentType: "image/jpeg" as const, width: 640, height: 480 });

describe("the memory media port", () => {
  it("uploads under the signed-in user's name and returns a valid attachment", async () => {
    const port = createMemoryMediaPorts({ uid: "ath9" });
    const attachment = await port.upload(image(), { alt: "My knee" });
    expect(isAttachment(attachment)).toBe(true);
    expect(parseAttachmentPath(attachment.path)?.authorUid).toBe("ath9");
    expect(attachment).toMatchObject({ alt: "My knee", bytes: 100, width: 640, height: 480 });
    expect(port.uploaded()).toHaveLength(1);
  });

  it("gives a link to an uploaded photo, and a drawing for a sample from a seed", async () => {
    const port = createMemoryMediaPorts();
    const uploaded = await port.upload(image());
    const [sample] = sampleAttachments(1);
    const urls = await port.urls("athlete-alex", [uploaded, sample]);
    expect(urls[uploaded.id].url.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(urls[sample.id].url.startsWith("data:image/svg+xml")).toBe(true);
    expect(urls[sample.id].expiresAt).toBeGreaterThan(Date.now());
  });

  it("forgets a photo that is removed", async () => {
    const port = createMemoryMediaPorts();
    const attachment = await port.upload(image());
    await port.remove(attachment);
    expect(port.uploaded()).toHaveLength(0);
  });

  it("can be set to fail, so the failure states can be shown", async () => {
    await expect(createMemoryMediaPorts({ uploads: "fail" }).upload(image())).rejects.toThrow();
    await expect(createMemoryMediaPorts({ urls: "fail" }).urls("a", sampleAttachments(1))).rejects.toThrow();
  });
});
