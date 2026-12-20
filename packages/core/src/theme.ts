import { createTheme, type MantineColorsTuple } from "@mantine/core";
import { brand, fontFamily, radius, shades } from "./tokens";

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
});
