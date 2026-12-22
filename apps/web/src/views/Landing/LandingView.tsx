"use client";

import Link from "next/link";
import { Button } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";
import { SiteHeader } from "../Shared/SiteHeader";
import classes from "./Landing.module.css";
import { SkipLink } from "../Shared/SkipLink";
import { Beliefs } from "./components/Beliefs";
import { ClosingBand } from "./components/ClosingBand";
import { CoachVoice } from "./components/CoachVoice";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { PeopleBehind } from "./components/PeopleBehind";
import { ProductShowcase } from "./components/ProductShowcase";
import { SiteFooter } from "./components/SiteFooter";
import { StorySection } from "./components/StorySection";

// The public front page: an introduction to the story, and an invitation to learn more. It is static content;
// the only thing that changes is the sign-in button, which follows the auth state. The button is never disabled: a
// visitor who is already signed in is sent on from the sign-in page.
export function LandingView() {
  const { status } = useAuth();
  const signedIn = status === "signed-in";
  const action = (
    <Button component={Link} href={signedIn ? "/app/" : "/sign-in/"} size="lg" className={classes.cta}>
      {signedIn ? "Open app" : "Log in with Google"}
    </Button>
  );

  return (
    <>
      <SkipLink />
      <SiteHeader tone="ink" />
      <main id="main">
        <Hero action={action} />
        <ProductShowcase />
        <StorySection />
        <HowItWorks />
        <Beliefs />
        <CoachVoice />
        <PeopleBehind />
        <ClosingBand action={action} />
      </main>
      <SiteFooter />
    </>
  );
}
