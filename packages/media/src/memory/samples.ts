// Sample photos for Storybook, the demo and tests. They are drawn, not photographed: two ridge lines and a sun, in the brand's
// colours (D-112, D-114). No real photo is shipped with the app.
import { attachmentPath, type Attachment } from "../model/attachment";

const INK = "#12161A";
const LILAC = "#CFC6F5";
const SUN = "#FFC93C";

/** A small drawing as a `data:` link, different for each seed. */
export function sampleImageUrl(seed: number, width = 640, height = 480): string {
  const rise = 150 + ((seed * 37) % 80);
  const sunX = 160 + ((seed * 91) % 320);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="${INK}"/>` +
    `<circle cx="${sunX}" cy="${rise + 20}" r="70" fill="${SUN}"/>` +
    `<path d="M0 ${rise + 40} Q ${width / 3} ${rise - 30} ${width / 2} ${rise + 30} T ${width} ${rise + 10} V ${height} H0 Z" fill="${INK}" stroke="${LILAC}" stroke-opacity="0.5" stroke-width="2"/>` +
    `<path d="M0 ${rise + 150} Q ${width / 4} ${rise + 90} ${width / 2} ${rise + 140} T ${width} ${rise + 120} V ${height} H0 Z" fill="${INK}" stroke="${LILAC}" stroke-width="2"/>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** A sample attachment with a path under `photos/{authorUid}/`. The memory port returns a drawing for it. */
export function sampleAttachment(n: number, authorUid = "athlete-alex", alt?: string): Attachment {
  const id = `sample-${n}`;
  return { id, path: attachmentPath(authorUid, id), contentType: "image/jpeg", bytes: 120_000 + n * 1000, width: 640, height: 480, ...(alt ? { alt } : {}) };
}

export function sampleAttachments(count: number, authorUid = "athlete-alex"): Attachment[] {
  return Array.from({ length: count }, (_, i) => sampleAttachment(i + 1, authorUid));
}
