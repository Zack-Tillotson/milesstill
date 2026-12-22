import type { Icon as PhosphorIcon, IconProps } from "@phosphor-icons/react";

export type BrandIconProps = IconProps & { color?: string };

// Every icon in the product is brand-colored: violet on white, lilac on ink (identity.md, section 4). The color
// is set by the global rule in Provider.tsx, so the icon follows the surface. Pass `color` to set it inline: a
// status color ("currentColor" takes the color of the text around it), or a dimmed color for a disabled icon.
// Buttons and disabled controls take their own text color, through the same global rule.
export function brandIcon(Icon: PhosphorIcon) {
  function BrandIcon({ weight = "duotone", color, style, ...rest }: BrandIconProps) {
    return <Icon weight={weight} data-milesstill-icon="" style={color ? { color, ...style } : style} {...rest} />;
  }
  BrandIcon.displayName = `BrandIcon(${Icon.displayName ?? "Icon"})`;
  return BrandIcon;
}
