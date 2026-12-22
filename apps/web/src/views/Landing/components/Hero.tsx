import Link from "next/link";
import { Button, Title } from "@mantine/core";
import { HeroScene, ghostOnInk } from "@milestill/core";
import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";
import { Eyebrow } from "./Eyebrow";

// The front page opens on an ink band (identity.md, section 5a: "Frame"). Behind the copy is the dusk scene: three
// ridges, a dotted route along the middle one, and one lime point of light at the end of it. That light is the only
// boom on the page (D-107). The scene fills the foot of the band, and the copy sits above it.
export function Hero({ action }: { action: ReactNode }) {
  return (
    <section aria-labelledby="hero-title" className={classes.hero}>
      <div className={classes.scene}>
        <HeroScene />
      </div>
      <PageContainer>
        <div className={classes.heroContent}>
          <Eyebrow tone="lilac">A record of the ordinary miles</Eyebrow>
          <Title id="hero-title" order={1} className={classes.heroTitle}>
            We keep track.
            <br />
            You keep going.
          </Title>
          <p className={classes.heroLead}>
            Miles Still is for the Tuesday eight kilometres in the rain, the long run that went slower than planned, and the
            week nobody sees. It keeps an honest record of what you did and how it felt.
          </p>
          <div className={classes.heroActions}>
            {action}
            <Button component={Link} href="#story" variant="outline" size="lg" className={classes.cta} style={ghostOnInk}>
              Our story
            </Button>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
