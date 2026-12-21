import { brand } from "../../tokens";

// The brand hero (docs/brand/identity.md, section 5): the dusk ridgeline, ink to violet sky, with one lime point
// of light on a ridge. It stands for the last light before sleep, and the miles still to go.
// The shape is generated from fixed harmonics, so the server render and the browser render are identical.

const WIDTH = 1440;
const HEIGHT = 420;

type Ridge = { base: number; amplitude: number; phase: number; harmonics: number[] };

/** The skyline height (in px) of a ridge at a fraction (0 to 1) across the frame. */
function ridgeY(ridge: Ridge, fraction: number): number {
  const t = fraction * Math.PI * 2;
  const offset = ridge.harmonics.reduce((sum, weight, k) => sum + weight * Math.sin((k + 1) * t + ridge.phase), 0);
  return HEIGHT * (ridge.base - ridge.amplitude * offset);
}

/** The closed path of a ridge, from the bottom-left corner up along its skyline and down to the bottom-right. */
function ridgePath(ridge: Ridge): string {
  const steps = 96;
  const points: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    points.push(`${((i / steps) * WIDTH).toFixed(1)} ${ridgeY(ridge, i / steps).toFixed(1)}`);
  }
  return `M0 ${HEIGHT} L${points.join(" L")} L${WIDTH} ${HEIGHT} Z`;
}

const farRidge: Ridge = { base: 0.62, amplitude: 0.06, phase: 0.6, harmonics: [1, 0.45, 0.2] };
const middleRidge: Ridge = { base: 0.74, amplitude: 0.07, phase: 2.1, harmonics: [0.9, 0.5, 0.25, 0.1] };
const nearRidge: Ridge = { base: 0.9, amplitude: 0.05, phase: 1.2, harmonics: [0.7, 0.35, 0.15] };

// The lime point of light sits on the middle ridge, a little right of centre.
const lightFraction = 0.7;
const lightX = lightFraction * WIDTH;
const lightY = ridgeY(middleRidge, lightFraction);

type Props = { className?: string; width?: string | number };

export function DuskRidge({ className, width = "100%" }: Props) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", width, height: "clamp(180px, 26vw, 380px)" }}
    >
      <defs>
        <linearGradient id="milestill-dusk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={brand.ink} />
          <stop offset="0.55" stopColor="#2A2448" />
          <stop offset="1" stopColor={brand.violet} />
        </linearGradient>
        <radialGradient id="milestill-dusk-light" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={brand.lime} stopOpacity="0.22" />
          <stop offset="1" stopColor={brand.lime} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="url(#milestill-dusk-sky)" />
      <path d={ridgePath(farRidge)} fill={brand.lilac} fillOpacity="0.16" />
      <path d={ridgePath(middleRidge)} fill={brand.noteDark} />
      <path d={ridgePath(nearRidge)} fill={brand.ink} />
      <circle cx={lightX} cy={lightY} r="44" fill="url(#milestill-dusk-light)" />
      <circle cx={lightX} cy={lightY} r="5" fill={brand.lime} />
    </svg>
  );
}
