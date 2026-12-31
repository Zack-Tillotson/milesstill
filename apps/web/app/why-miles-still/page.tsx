import type { Metadata } from "next";
import { WhyMilesStillView } from "../../src/views/WhyMilesStill/WhyMilesStillView";

const description = "Why Miles Still exists: a training journal for one runner's race, the people who follow it, and the things the app holds to.";

// Its own metadata, like the front page: its canonical address, and how a shared link looks. The social image is not made
// yet (docs/brand/logo.md), so the card is the plain summary.
export const metadata: Metadata = {
  title: "Why Miles Still",
  description,
  alternates: { canonical: "/why-miles-still/" },
  openGraph: { type: "website", siteName: "Miles Still", title: "Why Miles Still", description, url: "/why-miles-still/" },
  twitter: { card: "summary", title: "Why Miles Still", description },
};

export default function Page() {
  return <WhyMilesStillView />;
}
