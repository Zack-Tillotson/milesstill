import type { Metadata } from "next";
import { LandingView } from "../src/views/Landing/LandingView";

const description = "We keep track. You keep going. A record of the ordinary miles, and how they felt.";

// The front page's own metadata: its canonical address, and how it looks when a link to it is shared. The social image
// is not made yet (docs/brand/logo.md), so the card is the plain summary.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Miles Still", title: "Miles Still", description, url: "/" },
  twitter: { card: "summary", title: "Miles Still", description },
};

export default function Page() {
  return <LandingView />;
}
