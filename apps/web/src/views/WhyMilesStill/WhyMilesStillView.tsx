"use client";

import Link from "next/link";
import { Button, Title } from "@mantine/core";
import { useAuth } from "../../auth/AuthProvider";
import classes from "../Landing/Landing.module.css";
import { Beliefs } from "../Landing/components/Beliefs";
import { ClosingBand } from "../Landing/components/ClosingBand";
import { CoachVoice } from "../Landing/components/CoachVoice";
import { Eyebrow } from "../Landing/components/Eyebrow";
import { PeopleBehind } from "../Landing/components/PeopleBehind";
import { SiteFooter } from "../Landing/components/SiteFooter";
import { StorySection } from "../Landing/components/StorySection";
import { PageContainer } from "../Shared/PageContainer";
import { SiteHeader } from "../Shared/SiteHeader";
import { SkipLink } from "../Shared/SkipLink";

// The story behind the app, for anyone deciding whether it is for them (D-121). It is public: no sign-in, and no data. The
// front page sells the product; this page holds what the front page used to say about why it exists. The button is never
// disabled, as on the front page.
export function WhyMilesStillView() {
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
      <SiteHeader />
      <main id="main">
        <section aria-labelledby="why-title" className={classes.section}>
          <PageContainer>
            <div className={classes.pageIntro}>
              <Eyebrow>Why Miles Still</Eyebrow>
              <Title id="why-title" order={1} className={classes.pageTitle}>
                We keep track. You keep going.
              </Title>
              <p className={classes.lead}>What the app is for, who it is for, and what it holds to.</p>
            </div>
          </PageContainer>
        </section>
        <StorySection />
        <Beliefs />
        <CoachVoice />
        <PeopleBehind />
        <ClosingBand action={action} showWhy={false} />
      </main>
      <SiteFooter />
    </>
  );
}
