import type { ReactNode } from "react";
import type { Metadata } from "next";
import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import "@mantine/core/styles.css";
import "@fontsource-variable/manrope";
import { MilesStillProvider } from "@milestill/core";
import { AuthProvider } from "../src/auth/AuthProvider";
import { DataProviders } from "../src/data/DataProviders";

export const metadata: Metadata = {
  title: "Miles Still",
  description: "We keep track. You keep going.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="auto" />
      </head>
      <body>
        <MilesStillProvider>
          <AuthProvider>
            <DataProviders>{children}</DataProviders>
          </AuthProvider>
        </MilesStillProvider>
      </body>
    </html>
  );
}
