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
  [data-milestill-icon] { color: var(--milestill-violet); }
  .mantine-Button-root [data-milestill-icon] { color: inherit; }
  [data-disabled] [data-milestill-icon],
  :disabled [data-milestill-icon],
  [aria-disabled="true"] [data-milestill-icon] { color: var(--mantine-color-dimmed); }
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
      <style dangerouslySetInnerHTML={{ __html: brandIconRules }} />
      {children}
    </MantineProvider>
  );
}
