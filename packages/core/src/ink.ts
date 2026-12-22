import type { CSSProperties } from "react";

// A white outline button for ink surfaces (the front page's bands and header). The filled action stays the interactive
// blue. The colours are the ink variables from the theme, so there is one place that says what "on ink" means.
export const ghostOnInk = {
  "--button-color": "var(--milesstill-on-ink)",
  "--button-bd": "1px solid var(--milesstill-on-ink)",
  "--button-hover": "rgba(255, 255, 255, 0.12)",
} as CSSProperties;
