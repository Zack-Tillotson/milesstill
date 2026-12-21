import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import "@mantine/core/styles.css";
import "@fontsource-variable/manrope";
import { AppProviders } from "../src/AppProviders";

export const metadata: Metadata = {
  title: "Miles Still",
  description: "We keep track. You keep going. A record of the ordinary miles, and how they felt.",
  applicationName: "Miles Still",
};

export const viewport: Viewport = {
  themeColor: "#12161A",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="auto" />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
