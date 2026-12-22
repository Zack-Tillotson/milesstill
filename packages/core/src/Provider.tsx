"use client";

import type { ReactNode } from "react";
import { MantineProvider, type MantineColorScheme } from "@mantine/core";
import { cssVariablesResolver, theme } from "./theme";

type Props = {
  children: ReactNode;
  /** Force light or dark. Used by Storybook. In the app, leave unset to follow the system. */
  forceColorScheme?: Exclude<MantineColorScheme, "auto">;
};

// Icons take the brand colour of their surface (brandIcon.tsx). A button keeps its own text colour, so an icon on a
// filled button is white and on an outline button is the button's blue. A disabled control dims its icon.
// The order matters: the disabled rule comes last, so it wins over the button rule.
const brandIconRules = `
  [data-milesstill-icon] { color: var(--milesstill-violet); }
  .mantine-Button-root [data-milesstill-icon] { color: inherit; }
  [data-disabled] [data-milesstill-icon],
  :disabled [data-milesstill-icon],
  [aria-disabled="true"] [data-milesstill-icon] { color: var(--mantine-color-dimmed); }
`;

// In dark mode the page is the brand's dark background (tokens.json, color.dark.bg), not Mantine's default grey.
// Only the page: cards and inputs keep Mantine's dark surfaces.
const pageRules = `
  :root[data-mantine-color-scheme="dark"] body { background-color: var(--milesstill-ink); }
`;

// One provider for the app and for Storybook, so both render the same theme.
export function MilesStillProvider({ children, forceColorScheme }: Props) {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      defaultColorScheme="auto"
      forceColorScheme={forceColorScheme}
    >
      <style dangerouslySetInnerHTML={{ __html: brandIconRules + pageRules }} />
      {children}
    </MantineProvider>
  );
}
