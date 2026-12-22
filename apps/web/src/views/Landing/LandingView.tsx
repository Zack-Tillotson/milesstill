"use client";

import Link from "next/link";
import { Button } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";
import { SiteHeader } from "../Shared/SiteHeader";
import classes from "./Landing.module.css";
import { SkipLink } from "../Shared/SkipLink";
import { ClosingBand } from "./components/ClosingBand";
import { CoachBand } from "./components/CoachBand";
import { Differentiators } from "./components/Differentiators";
import { FactsStrip } from "./components/FactsStrip";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { InlineCta } from "./components/InlineCta";
import { ProductShowcase } from "./components/ProductShowcase";
import { SiteFooter } from "./components/SiteFooter";

// The public front page (D-121): who the app is for, how it works, the screens that do it, what is different, and one
// action, repeated. The story lives on /why-miles-still/. It is static content; the only thing that changes is the
// sign-in button, which follows the auth state. The button is never disabled: a visitor who is already signed in is sent
// on from the sign-in page.
export function LandingView() {
  const { status } = useAuth();
  const signedIn = status === "signed-in";
  const action = (
    <Button component={Link} href={signedIn ? "/app/" : "/sign-in/"} size="lg" className={classes.cta}>
      {signedIn ? "Open app" : "Log in"}
    </Button>
  );

  return (
    <>
      <SkipLink />
      <SiteHeader tone="ink" />
      <main id="main">
        <Hero action={action} />
        <HowItWorks />
        <ProductShowcase />
        <InlineCta action={action} />
        <Differentiators />
        <FactsStrip />
        <CoachBand />
        <ClosingBand action={action} />
      </main>
      <SiteFooter />
    </>
  );
}
