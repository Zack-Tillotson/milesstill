import { describe, expect, it } from "vitest";
import { prepareImage, type ImageEnv } from "./prepareImage";
import { ATTACHMENT_LIMITS } from "../model/attachment";

const file = (size: number, type = "image/jpeg") => ({ size, type }) as File;
const blobOf = (size: number) => ({ size }) as Blob;

function env(decoded: { width: number; height: number } | "fail", sizes: (call: number, width: number, quality: number) => number | null): ImageEnv & { calls: { width: number; height: number; quality: number }[] } {
  const calls: { width: number; height: number; quality: number }[] = [];
  return {
    calls,
    async decode() {
      if (decoded === "fail") throw new Error("cannot decode");
      return decoded;
    },
    async encode(width, height, quality) {
      calls.push({ width, height, quality });
      const size = sizes(calls.length, width, quality);
      return size === null ? null : blobOf(size);
    },
  };
}

describe("prepareImage", () => {
  it("refuses a file that is not a photo, or is too large, without decoding it", async () => {
    const e = env({ width: 10, height: 10 }, () => 1);
    expect(await prepareImage(file(10, "application/pdf"), e)).toMatchObject({ ok: false, message: "That file is not a photo." });
    expect(await prepareImage(file(ATTACHMENT_LIMITS.maxInputBytes + 1), e)).toMatchObject({ ok: false });
    expect(e.calls).toHaveLength(0);
  });

  it("resizes to the longest side and encodes a JPEG", async () => {
    const e = env({ width: 4000, height: 3000 }, () => 400_000);
    const result = await prepareImage(file(3_000_000), e);
    expect(result).toMatchObject({ ok: true, image: { contentType: "image/jpeg", width: 2048, height: 1536 } });
    expect(e.calls).toEqual([{ width: 2048, height: 1536, quality: 0.8 }]);
  });

  it("does not enlarge a small photo", async () => {
    const e = env({ width: 600, height: 400 }, () => 50_000);
    expect(await prepareImage(file(60_000), e)).toMatchObject({ ok: true, image: { width: 600, height: 400 } });
  });

  it("lowers the quality, then the size, until the photo fits", async () => {
    const e = env({ width: 2048, height: 2048 }, (_call, width, quality) => (quality > 0.45 || width > 1500 ? ATTACHMENT_LIMITS.maxBytes + 1 : 1_000_000));
    const result = await prepareImage(file(9_000_000), e);
    expect(result.ok).toBe(true);
    expect(e.calls[0].quality).toBe(0.8);
    expect(e.calls[1].quality).toBe(0.6);
    expect(e.calls[2].quality).toBe(0.45);
    expect(e.calls.at(-1)!.width).toBeLessThanOrEqual(1500);
  });

  it("gives up with a plain message when it never fits, or cannot decode or encode", async () => {
    expect(await prepareImage(file(1000), env({ width: 100, height: 100 }, () => ATTACHMENT_LIMITS.maxBytes * 2))).toMatchObject({ ok: false, message: "That photo is too large to send." });
    expect(await prepareImage(file(1000), env("fail", () => 1))).toMatchObject({ ok: false, message: "That photo could not be opened. Try a JPEG or PNG." });
    expect(await prepareImage(file(1000), env({ width: 100, height: 100 }, () => null))).toMatchObject({ ok: false, message: "That photo could not be prepared." });
  });
});
