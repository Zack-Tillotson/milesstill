// Renders the app's PNG icons from the brand's icon file (docs/brand/logo/icon-mi-ink.svg), which is the source of truth
// (docs/brand/logo.md). Run `node scripts/build-app-icons.mjs` after the icon changes, and commit the PNGs.
//
//   apps/web/public/icons/icon-192.png, icon-512.png   the icon as drawn: an ink rounded square (manifest, purpose "any")
//   apps/web/public/icons/icon-maskable-512.png        full-bleed ink with the mark inside the safe zone (purpose "maskable")
//   apps/web/app/apple-icon.png                        180 px, full-bleed, because iOS rounds the corners itself
//
// It uses the copy of `sharp` that Next.js already depends on, so the repository has no extra dependency for it.
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

function loadSharp() {
  try {
    const fromWeb = createRequire(`${root}apps/web/package.json`);
    return createRequire(fromWeb.resolve("next/package.json"))("sharp");
  } catch (error) {
    throw new Error(`Could not load sharp from the Next.js install. Run pnpm install first. ${error.message}`);
  }
}
const sharp = loadSharp();

const source = readFileSync(`${root}docs/brand/logo/icon-mi-ink.svg`, "utf8");
const ink = /<rect[^>]*fill="(#[0-9A-Fa-f]{6})"/.exec(source)?.[1];
const group = /<g transform="[^"]+">[\s\S]*<\/g>/.exec(source)?.[0];
if (!ink || !group) throw new Error("docs/brand/logo/icon-mi-ink.svg does not have the expected rect and group.");

// The mark's box inside the 512 square, from the group's transform (translate 44.93 384, scale 3.483, 113.2 by 73.5 units).
const markCentre = { x: 44.93 + (113.2 * 3.483) / 2, y: 384 - (73.5 * 3.483) / 2 };

/** Full-bleed ink with the mark scaled to sit inside the safe zone (the middle 80%, as a circle). */
function fullBleedSvg(scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="${ink}"/><g transform="translate(256 256) scale(${scale}) translate(${-markCentre.x} ${-markCentre.y})">${group}</g></svg>`;
}

const outputs = [
  { file: "apps/web/public/icons/icon-192.png", svg: source, size: 192 },
  { file: "apps/web/public/icons/icon-512.png", svg: source, size: 512 },
  { file: "apps/web/public/icons/icon-maskable-512.png", svg: fullBleedSvg(0.8), size: 512 },
  { file: "apps/web/app/apple-icon.png", svg: fullBleedSvg(0.8), size: 180 },
];

mkdirSync(`${root}apps/web/public/icons`, { recursive: true });
for (const { file, svg, size } of outputs) {
  // Render large, then reduce, so the edges stay crisp.
  await sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`${root}${file}`);
  console.log(`${file} (${size} x ${size})`);
}
