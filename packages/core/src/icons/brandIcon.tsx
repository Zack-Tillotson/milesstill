import type { Icon as PhosphorIcon, IconProps } from "@phosphor-icons/react";

export type BrandIconProps = IconProps & { color?: string };

// Every icon in the product is brand-coloured: violet on white, lilac on ink (identity.md, section 4). The colour
// is set by the global rule in Provider.tsx, so the icon follows the surface. Pass `color` to set it inline: a
// status colour ("currentColor" takes the colour of the text around it), or a dimmed colour for a disabled icon.
// Buttons and disabled controls take their own text colour, through the same global rule.
export function brandIcon(Icon: PhosphorIcon) {
  function BrandIcon({ weight = "duotone", color, style, ...rest }: BrandIconProps) {
    return <Icon weight={weight} data-milesstill-icon="" style={color ? { color, ...style } : style} {...rest} />;
  }
  BrandIcon.displayName = `BrandIcon(${Icon.displayName ?? "Icon"})`;
  return BrandIcon;
}
