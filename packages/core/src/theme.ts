import {
  createTheme,
  defaultVariantColorsResolver,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from "@mantine/core";
import { brand, brandViolet, darkMode, fontFamily, lightMode, radius, rule, shades, textMuted } from "./tokens";

// Interactive blue is the Mantine primary colour, so buttons, links, and focus use it by default.
const interactive = shades.interactive as unknown as MantineColorsTuple;

export const theme = createTheme({
  primaryColor: "interactive",
  primaryShade: { light: 6, dark: 4 },
  colors: {
    interactive,
    success: shades.success as unknown as MantineColorsTuple,
    warning: shades.warning as unknown as MantineColorsTuple,
    error: shades.error as unknown as MantineColorsTuple,
    info: shades.info as unknown as MantineColorsTuple,
  },
  fontFamily,
  headings: { fontFamily, fontWeight: "700" },
  defaultRadius: "md",
  radius: { xs: `${radius.xs}px`, sm: `${radius.sm}px`, md: `${radius.md}px`, lg: `${radius.lg}px` },
  focusRing: "auto",
  other: { brand },
  // The interactive fill takes its text colour from the --mantine-color-interactive-on-filled variable (white in light,
  // navy in dark). Mantine's default is white, which fails in dark mode. Other colours use Mantine's default.
  variantColorResolver: (input) => {
    const resolved = defaultVariantColorsResolver(input);
    if (input.variant === "filled" && input.color === "interactive") {
      return { ...resolved, color: "var(--mantine-color-interactive-on-filled)" };
    }
    return resolved;
  },
});

// Mantine's defaults fail AA in places, so the brand values replace them. This resolver goes on the provider.
// - dimmed text is gray-6 (about 3.5:1 on white): use the brand's muted text.
// - the error colour for input messages and borders is a red outside the brand: use the error colour.
// - in dark mode, the interactive and status fills are lighter (shade 4), which fails with white text:
//   the fills keep shade 6, and the text uses the dark-mode colours from tokens.json.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  // Brand colours for layout code that needs them outside a Mantine component (the public pages).
  variables: {
    "--milesstill-ink": brand.ink,
    "--milesstill-on-ink": "#FFFFFF",
    "--milesstill-ink-rule": "rgba(207, 198, 245, 0.18)",
    "--milesstill-lilac": brand.lilac,
    "--milesstill-lime": brand.lime,
  },
  light: {
    "--milesstill-violet": brandViolet.light,
    "--milesstill-rule": rule.light,
    "--milesstill-note": brand.note,
    "--mantine-color-dimmed": textMuted.light,
    "--mantine-color-error": shades.error[6],
    "--mantine-color-interactive-on-filled": lightMode.onInteractive,
  },
  dark: {
    "--milesstill-violet": brandViolet.dark,
    "--milesstill-rule": rule.dark,
    "--milesstill-note": brand.noteDark,
    "--mantine-color-dimmed": textMuted.dark,
    "--mantine-color-error": darkMode.error,
    "--mantine-color-interactive-filled": darkMode.interactive,
    "--mantine-color-interactive-filled-hover": darkMode.interactiveHover,
    "--mantine-color-interactive-text": darkMode.interactive,
    "--mantine-color-interactive-on-filled": darkMode.onInteractive,
    "--mantine-color-success-text": darkMode.success,
    "--mantine-color-warning-text": darkMode.warning,
    "--mantine-color-error-text": darkMode.error,
    "--mantine-color-info-text": darkMode.info,
    "--mantine-color-success-filled": shades.success[6],
    "--mantine-color-success-filled-hover": shades.success[7],
    "--mantine-color-warning-filled": shades.warning[6],
    "--mantine-color-warning-filled-hover": shades.warning[7],
    "--mantine-color-error-filled": shades.error[6],
    "--mantine-color-error-filled-hover": shades.error[7],
    "--mantine-color-info-filled": shades.info[6],
    "--mantine-color-info-filled-hover": shades.info[7],
  },
});
