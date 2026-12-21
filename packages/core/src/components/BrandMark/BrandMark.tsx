import { appIcons, appIconViewBox } from "../../brand/logoData";

export type BrandMarkVariant = "ink" | "white";

type Props = {
  /** Ink square with a lime "i" (app icon, favicon), or white square with a violet "i" for light surfaces. */
  variant?: BrandMarkVariant;
  /** Size in px. Minimum 16 (docs/brand/logo.md). */
  size?: number;
  title?: string;
};

// The "mi" icon: the app icon and favicon. The "i" is the spark, in the brand colour (D-048).
export function BrandMark({ variant = "ink", size = 32, title = "Miles Still" }: Props) {
  const icon = appIcons[variant];
  return (
    <svg role="img" aria-label={title} viewBox={appIconViewBox} width={size} height={size} style={{ display: "block", flexShrink: 0 }}>
      <title>{title}</title>
      <rect
        width="512"
        height="512"
        rx={icon.rect.rx}
        fill={icon.rect.fill}
        stroke={icon.rect.stroke ?? undefined}
        strokeWidth={icon.rect.strokeWidth ?? undefined}
      />
      <g transform={icon.transform}>
        {icon.paths.map((path, index) => (
          <path key={index} d={path.d} fill={path.fill} />
        ))}
      </g>
    </svg>
  );
}
