"use client";

import type { ReactNode } from "react";
import { MantineProvider, type MantineColorScheme } from "@mantine/core";
import { cssVariablesResolver, theme } from "./theme";

type Props = {
  children: ReactNode;
  /** Force light or dark. Used by Storybook. In the app, leave unset to follow the system. */
  forceColorScheme?: Exclude<MantineColorScheme, "auto">;
};

// One provider for the app and for Storybook, so both render the same theme.
export function MilesStillProvider({ children, forceColorScheme }: Props) {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      defaultColorScheme="auto"
      forceColorScheme={forceColorScheme}
    >
      {children}
    </MantineProvider>
  );
}
