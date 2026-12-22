import { brand } from "../../tokens";

// The brand hero (docs/brand/identity.md, section 5) as a scene for the top of the front page: a dusk sky, a large yellow
// sun peeking over the light purple ridge behind, a dark middle ridge with a thick trail along it, and a dark foreground ridge.
// The sun is the one moment of colour in the hero (D-112, D-113).
//
// It fills the box it is put in. On load the scene pans in from the side, like a camera turning: each ridge slides in
// horizontally, the near ones further than the far ones, and the trail is drawn as the middle ridge arrives. When the pan has
// settled, the sun rises from behind the ridge, slowly. The whole thing ends within five seconds and does not loop, because
// content that moves on its own for longer than that needs a way to pause it (WCAG 2.2.2). Under prefers-reduced-motion nothing
// animates and the final frame is shown. The shapes come from fixed harmonics, so the server render and the browser render match.

const WIDTH = 1440;
const HEIGHT = 440;

type Ridge = { base: number; amplitude: number; phase: number; harmonics: number[] };

/** The skyline height of a ridge at a fraction (0 to 1) across the frame. Fractions outside 0 to 1 continue the shape. */
function ridgeY(ridge: Ridge, fraction: number): number {
  const t = fraction * Math.PI * 2;
  const offset = ridge.harmonics.reduce((sum, weight, k) => sum + weight * Math.sin((k + 1) * t + ridge.phase), 0);
  return HEIGHT * (ridge.base - ridge.amplitude * offset);
}

// A ridge is drawn past the left edge, as far as the longest pan, so no gap shows while it slides in.
const LEFT_OVERSCAN = 0.5;
const STEPS = 144;

/** The closed path of a ridge, from the bottom-left up along its skyline and down to the bottom-right. */
function ridgePath(ridge: Ridge): string {
  const points: string[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const fraction = -LEFT_OVERSCAN + (i / STEPS) * (1 + LEFT_OVERSCAN);
    points.push(`${(fraction * WIDTH).toFixed(1)} ${ridgeY(ridge, fraction).toFixed(1)}`);
  }
  return `M${-LEFT_OVERSCAN * WIDTH} ${HEIGHT} L${points.join(" L")} L${WIDTH} ${HEIGHT} Z`;
}

const farRidge: Ridge = { base: 0.62, amplitude: 0.06, phase: 0.6, harmonics: [1, 0.45, 0.2] };
const middleRidge: Ridge = { base: 0.78, amplitude: 0.05, phase: 2.1, harmonics: [0.9, 0.5, 0.25, 0.1] };
const nearRidge: Ridge = { base: 0.93, amplitude: 0.035, phase: 1.2, harmonics: [0.7, 0.35, 0.15] };

/** The light purple of the far ridge. It is opaque, so the sun is hidden where the ridge is in front of it. */
export const FAR_RIDGE_COLOR = "#6E5EBB";

/** The sun's colour. The brand's lime is the wordmark's "i", and the sun is not a brand colour, so it is a warm yellow. */
export const SUN_COLOR = "#FFC93C";

// The sun is a large disc, right of centre, behind the far ridge. Its centre sits below that ridge's skyline by most of its
// radius, so only the top of it shows.
const sunFraction = 0.6;
const sunX = sunFraction * WIDTH;
const sunRadius = 200;
const sunCentreY = ridgeY(farRidge, sunFraction) + sunRadius * 0.62;
/** How far down the sun starts: a little more than the part of it that shows, so it is hidden behind the ridge. */
const SUN_HIDDEN_DROP = Math.round(sunRadius * (1 - 0.62) + 40);

// The trail runs along the middle ridge, a little below its skyline, from the left edge to below the sun.
function routePath(): string {
  const from = 0.02;
  const steps = 64;
  const points: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const fraction = from + ((sunFraction - from) * i) / steps;
    points.push(`${(fraction * WIDTH).toFixed(1)} ${(ridgeY(middleRidge, fraction) + 16).toFixed(1)}`);
  }
  return `M${points.join(" L")}`;
}

const route = routePath();

/** The animation's timings, in seconds. The sun starts as the pan comes to rest, and everything ends within five seconds. */
export const heroSceneTimings = { pan: 3.2, drawDelay: 0.4, draw: 4.4, sunDelay: 2.2, sun: 2.6, glowDelay: 3, glow: 1.8 } as const;
const t = heroSceneTimings;

/**
 * The scene's animation. It is declared only for users who have not asked for less motion, so the default is the final
 * frame. Each layer pans in from the right by its own distance (`--ms-from`): the far layers start close to home and the
 * near layers start far off, so the near ones move faster, as they do when a camera turns. The trail is drawn slowly while
 * it does. The sun then rises at a constant speed (no easing, as a sun moves), the only vertical movement, from just far
 * enough down to be hidden behind the far ridge.
 */
export const heroSceneCss = `
@media (prefers-reduced-motion: no-preference) {
  .ms-hs-pan-far { --ms-from: 260px; animation: ms-hs-pan ${t.pan}s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  .ms-hs-pan-mid { --ms-from: 480px; animation: ms-hs-pan ${t.pan}s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  .ms-hs-pan-near { --ms-from: 760px; animation: ms-hs-pan ${t.pan}s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  .ms-hs-draw { animation: ms-hs-draw ${t.draw}s cubic-bezier(0.45, 0, 0.55, 1) ${t.drawDelay}s both; }
  .ms-hs-sun { animation: ms-hs-rise ${t.sun}s linear ${t.sunDelay}s both; }
  .ms-hs-glow { animation: ms-hs-fade ${t.glow}s ease-out ${t.glowDelay}s both; }
}
@keyframes ms-hs-pan { from { transform: translateX(var(--ms-from)); } to { transform: none; } }
@keyframes ms-hs-rise { from { transform: translateY(${SUN_HIDDEN_DROP}px); } to { transform: none; } }
@keyframes ms-hs-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ms-hs-fade { from { opacity: 0; } to { opacity: 1; } }
`;

type Props = { className?: string };

export function HeroScene({ className }: Props) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      <style dangerouslySetInnerHTML={{ __html: heroSceneCss }} />
      <defs>
        <linearGradient id="ms-hs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={brand.violet} stopOpacity="0" />
          <stop offset="1" stopColor={brand.violet} stopOpacity="1" />
        </linearGradient>
        <radialGradient id="ms-hs-sun-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={SUN_COLOR} stopOpacity="0.35" />
          <stop offset="1" stopColor={SUN_COLOR} stopOpacity="0" />
        </radialGradient>
        <mask id="ms-hs-route-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
          <path
            className="ms-hs-draw"
            d={route}
            pathLength="1"
            fill="none"
            stroke="#fff"
            strokeWidth="26"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset="0"
          />
        </mask>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill={brand.ink} />
      <rect width={WIDTH} height={HEIGHT} fill="url(#ms-hs-sky)" />
      <g className="ms-hs-pan-far">
        <g className="ms-hs-sun">
          <circle className="ms-hs-glow" cx={sunX} cy={sunCentreY} r={sunRadius * 2} fill="url(#ms-hs-sun-glow)" />
          <circle cx={sunX} cy={sunCentreY} r={sunRadius} fill={SUN_COLOR} />
        </g>
        <path d={ridgePath(farRidge)} fill={FAR_RIDGE_COLOR} />
      </g>
      <g className="ms-hs-pan-mid">
        <path d={ridgePath(middleRidge)} fill={brand.noteDark} />
        <g mask="url(#ms-hs-route-mask)">
          <path d={route} fill="none" stroke={brand.lilac} strokeOpacity="0.9" strokeWidth="9" strokeLinecap="round" strokeDasharray="16 9" />
        </g>
      </g>
      <g className="ms-hs-pan-near">
        <path d={ridgePath(nearRidge)} fill={brand.ink} />
      </g>
    </svg>
  );
}
