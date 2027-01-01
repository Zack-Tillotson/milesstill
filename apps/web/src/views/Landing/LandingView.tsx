"use client";

import Link from "next/link";
import { Button } from "@mantine/core";
import { SiteHeader } from "../Shared/SiteHeader";
import classes from "./Landing.module.css";
import { SkipLink } from "../Shared/SkipLink";
import { ClosingBand } from "./components/ClosingBand";
import { Differentiators } from "./components/Differentiators";
import { FactsStrip } from "./components/FactsStrip";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { InlineCta } from "./components/InlineCta";
import { ProductShowcase } from "./components/ProductShowcase";
import { SiteFooter } from "./components/SiteFooter";

// The public front page (D-121): a light advert for one runner's race. It says what the app is, what the people who follow
// will see, and gives one action, repeated between sections and at the close: open the app. The hero is text only. A
// signed-out visitor goes through sign-in from there. The story lives on /why-miles-still/. The header follows the auth
// state (Log in, or Open app). The button is never disabled.
export function LandingView() {
  const action = (
    <Button component={Link} href="/app/" size="lg" className={classes.cta}>
      Open the app
    </Button>
  );

  return (
    <>
      <SkipLink />
      <SiteHeader tone="ink" />
      <main id="main">
        <Hero />
        <HowItWorks />
        <ProductShowcase />
        <InlineCta action={action} />
        <Differentiators />
        <FactsStrip />
        <ClosingBand action={action} />
      </main>
      <SiteFooter />
    </>
  );
}
