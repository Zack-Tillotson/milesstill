"use client";

import Link from "next/link";
import { Button } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";
import { SiteHeader } from "../Shared/SiteHeader";
import { Beliefs } from "./components/Beliefs";
import { ClosingBand } from "./components/ClosingBand";
import { CoachVoice } from "./components/CoachVoice";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { PeopleBehind } from "./components/PeopleBehind";
import { SiteFooter } from "./components/SiteFooter";
import { StorySection } from "./components/StorySection";

// The public front page: an introduction to the story, and an invitation to learn more. It is static content;
// the only thing that changes is the sign-in button, which follows the auth state.
export function LandingView() {
  const { status } = useAuth();
  const signedIn = status === "signed-in";
  const action = signedIn ? (
    <Button component={Link} href="/app/" size="lg">
      Open app
    </Button>
  ) : (
    <Button component={Link} href="/sign-in/" size="lg" disabled={status === "loading"}>
      Log in with Google
    </Button>
  );

  return (
    <>
      <SiteHeader tone="ink" />
      <main>
        <Hero action={action} />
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
