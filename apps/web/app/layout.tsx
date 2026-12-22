import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import "@mantine/core/styles.css";
import "@fontsource-variable/manrope";
import { AppProviders } from "../src/AppProviders";

export const metadata: Metadata = {
  // The base for relative URLs in the metadata (canonical, social cards). It is the production site.
  metadataBase: new URL("https://miles-still.web.app"),
  title: "Miles Still",
  description: "We keep track. You keep going. A record of the ordinary miles, and how they felt.",
  applicationName: "Miles Still",
  // Added to an iPhone's home screen, it opens as an app, with a dark status bar over the ink.
  appleWebApp: { capable: true, title: "Miles Still", statusBarStyle: "black-translucent" },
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
