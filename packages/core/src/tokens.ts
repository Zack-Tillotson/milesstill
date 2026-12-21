// Colour, type, and space values for Miles Still.
// Source of truth: docs/brand/tokens.json. A test in this package fails if these drift from it.
// The colour ramps are generated from the base values, with each base at shade 6.

export const shades = {
  interactive: ["#EEF3FD", "#CCDBFA", "#ABC3F7", "#89ABF4", "#6893F1", "#467BEE", "#2563EB", "#1E51C0", "#173F95", "#112D6A"],
  success: ["#ECF5EF", "#C8E1D2", "#A5CEB4", "#81BA96", "#5DA778", "#39935B", "#15803D", "#116932", "#0D5127", "#093A1B"],
  warning: ["#F9F1EB", "#EED7C6", "#E2BCA0", "#D6A27A", "#CB8854", "#C06D2F", "#B45309", "#934407", "#723506", "#512504"],
  error: ["#F9EDED", "#EFCACA", "#E4A7A7", "#D98484", "#CE6262", "#C43F3F", "#B91C1C", "#971717", "#751212", "#530D0D"],
  info: ["#EBF3F7", "#C4DCE9", "#9EC5DB", "#77AECC", "#5097BE", "#2A80AF", "#0369A1", "#025683", "#024266", "#012F48"],
} as const;

export const brand = {
  ink: "#12161A",
  lilac: "#CFC6F5",
  violet: "#5B46B8",
  lime: "#C6F135",
  note: "#F2F0FB",
  noteDark: "#1E1B2E",
} as const;

// Dividers and rules (docs/brand/tokens.json, color.*.rule).
export const rule = { light: "#D9DDDE", dark: "#2E3640" } as const;

// The brand violet is lilac's twin for white. On ink it is lilac (tokens.json, color.dark.brandViolet).
export const brandViolet = { light: "#5B46B8", dark: "#CFC6F5" } as const;

// Muted text (Mantine's "dimmed"). The Mantine default is too light for AA on white; see theme.ts.
export const textMuted = { light: "#4F585B", dark: "#B6C0CC" } as const;

// Colours that change in dark mode (docs/brand/tokens.json, color.dark). theme.ts uses these where Mantine's
// defaults fail contrast: the interactive fill, its text, and status text on the dark background.
export const darkMode = {
  interactive: "#8AB4FF",
  interactiveHover: "#A8C7FF",
  onInteractive: "#0B1B3A",
  success: "#5CC98A",
  warning: "#F2B84B",
  error: "#FF8A80",
  info: "#5AB8E8",
} as const;

export const lightMode = {
  onInteractive: "#FFFFFF",
} as const;

export const fontFamily = 'Manrope, system-ui, -apple-system, "Segoe UI", sans-serif';

export const radius = { xs: 2, sm: 2, md: 4, lg: 6 } as const;

export const spacing = {
  xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48, xxxl: 64,
} as const;
