import { brand } from "../../tokens";

// The brand hero (docs/brand/identity.md, section 5) as a scene for the top of the front page, drawn as line art: two
// ridges as thin lilac lines on the ink, and one flat yellow sun behind the far ridge, with only its top showing. There is
// no gradient, no glow and no fill beyond the ink. The sun is the one moment of colour (D-112, D-113, D-114).
//
// The ridges scroll sideways for ever, slowly, as if the camera were moving along the ground: the near ridge faster than
// the far one. The sun does not move, and the far ridge passes in front of it. Each ridge is a tile that repeats, and the
// layer slides exactly one tile and starts again, so the loop has no seam. The layers are HTML elements with their own
// compositing layer (`will-change: transform`), so the browser animates them off the main thread: SVG elements animate on the
// main thread, and stall when the page is busy.
//
// Movement that starts on its own and lasts longer than five seconds needs a way to pause it (WCAG 2.2.2). The scene
// takes `paused`, and the page puts a control beside it. Under prefers-reduced-motion nothing moves at all.
// The shapes come from fixed harmonics, so the server render and the browser render match.

const TILE_WIDTH = 1440;
const HEIGHT = 440;
/** How many tiles a layer holds. The layer slides one tile, so it must be wider than the box by at least a tile. */
const TILES = 5;

type Ridge = { base: number; amplitude: number; phase: number; harmonics: number[] };

/** The skyline height of a ridge at a fraction (0 to 1) of a tile. The harmonics are whole, so the shape repeats every tile. */
function ridgeY(ridge: Ridge, fraction: number): number {
  const t = fraction * Math.PI * 2;
  const offset = ridge.harmonics.reduce((sum, weight, k) => sum + weight * Math.sin((k + 1) * t + ridge.phase), 0);
  return HEIGHT * (ridge.base - ridge.amplitude * offset);
}

const STEPS_PER_TILE = 96;

/** The skyline across every tile of a layer, as points. Each tile repeats the same points, so the join is exact. */
function skylinePoints(ridge: Ridge): string[] {
  const tile: number[] = [];
  for (let i = 0; i < STEPS_PER_TILE; i += 1) tile.push(ridgeY(ridge, i / STEPS_PER_TILE));
  const points: string[] = [];
  for (let n = 0; n < TILES; n += 1) {
    for (let i = 0; i < STEPS_PER_TILE; i += 1) {
      points.push(`${(n * TILE_WIDTH + (i / STEPS_PER_TILE) * TILE_WIDTH).toFixed(1)} ${tile[i].toFixed(1)}`);
    }
  }
  points.push(`${TILES * TILE_WIDTH} ${tile[0].toFixed(1)}`);
  return points;
}

/** The open path of a ridge's skyline: the line that is drawn. */
function skylinePath(ridge: Ridge): string {
  return `M${skylinePoints(ridge).join(" L")}`;
}

/** The closed path under the skyline, filled with the ink so it hides what is behind it. */
function groundPath(ridge: Ridge): string {
  return `${skylinePath(ridge)} L${TILES * TILE_WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;
}

// Two gentle ridges, each a few slow swells.
const farRidge: Ridge = { base: 0.64, amplitude: 0.06, phase: 0.6, harmonics: [1, 0.3] };
const nearRidge: Ridge = { base: 0.88, amplitude: 0.05, phase: 1.9, harmonics: [1, 0.35] };

/** The sun's colour. The brand's lime is the wordmark's "i", and the sun is not a brand colour, so it is a warm yellow. */
export const SUN_COLOR = "#FFC93C";

// The sun is a large disc, a little right of centre, behind the far ridge. The ridge passes in front of it as it scrolls,
// so its centre sits below the ridge's average skyline by most of its radius, and only the top shows.
const sunFraction = 0.56;
const sunX = sunFraction * TILE_WIDTH;
const sunRadius = 250;
const sunCentreY = HEIGHT * farRidge.base + sunRadius * 0.62;

/** How long each layer takes to slide one tile, in seconds. The near ridge is faster, as a nearer thing is. */
export const heroSceneTimings = { far: 40, near: 20 } as const;
const t = heroSceneTimings;

/**
 * The scene's layout and animation. The motion is declared only for users who have not asked for less motion, so the
 * default is still. A layer holds `TILES` tiles and slides one of them (`-100% / TILES` of its own width), then repeats.
 */
export const heroSceneCss = `
.ms-hs { position: relative; width: 100%; height: 100%; overflow: hidden; }
.ms-hs-sun, .ms-hs-layer { position: absolute; bottom: 0; height: 100%; }
.ms-hs-sun { left: 50%; aspect-ratio: ${TILE_WIDTH} / ${HEIGHT}; transform: translateX(-50%); }
.ms-hs-layer { left: 0; aspect-ratio: ${TILES * TILE_WIDTH} / ${HEIGHT}; will-change: transform; }
.ms-hs svg { display: block; width: 100%; height: 100%; }
@media (prefers-reduced-motion: no-preference) {
  .ms-hs-far { animation: ms-hs-drift ${t.far}s linear infinite; }
  .ms-hs-near { animation: ms-hs-drift ${t.near}s linear infinite; }
  .ms-hs[data-paused] .ms-hs-layer { animation-play-state: paused; }
}
@keyframes ms-hs-drift { from { transform: translateX(0); } to { transform: translateX(-${100 / TILES}%); } }
`;

type Props = {
  className?: string;
  /** Stops the scroll where it is. The page offers this as a control. */
  paused?: boolean;
};

export function HeroScene({ className, paused = false }: Props) {
  return (
    <div className={`ms-hs${className ? ` ${className}` : ""}`} aria-hidden="true" data-paused={paused ? "" : undefined}>
      <style dangerouslySetInnerHTML={{ __html: heroSceneCss }} />
      <div className="ms-hs-sun">
        <svg viewBox={`0 0 ${TILE_WIDTH} ${HEIGHT}`} focusable="false">
          <circle cx={sunX} cy={sunCentreY} r={sunRadius} fill={SUN_COLOR} />
        </svg>
      </div>
      <div className="ms-hs-layer ms-hs-far">
        <svg viewBox={`0 0 ${TILES * TILE_WIDTH} ${HEIGHT}`} focusable="false">
          <path d={groundPath(farRidge)} fill={brand.ink} />
          <path d={skylinePath(farRidge)} fill="none" stroke={brand.lilac} strokeOpacity="0.35" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="ms-hs-layer ms-hs-near">
        <svg viewBox={`0 0 ${TILES * TILE_WIDTH} ${HEIGHT}`} focusable="false">
          <path d={groundPath(nearRidge)} fill={brand.ink} />
          <path d={skylinePath(nearRidge)} fill="none" stroke={brand.lilac} strokeOpacity="0.8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  );
}
