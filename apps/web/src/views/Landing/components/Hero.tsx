import Link from "next/link";
import { useState } from "react";
import { ActionIcon, Button, Title } from "@mantine/core";
import { HeroScene, ghostOnInk, icons } from "@milesstill/core";
import type { CSSProperties } from "react";
import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";
import { Eyebrow } from "./Eyebrow";

// The front page opens on an ink band (identity.md, section 5a: "Frame"). It is text: it says who the app is for and what
// it does, and gives one action (D-121). The product screens come below it. Behind the foot of the band is the dusk scene,
// two ridges and one yellow sun (D-113, D-114). No text lies on the ridges.
// A quiet outline for the pause control on the ink: lilac, like the ridge lines.
const toggleOnInk = {
  "--ai-color": "var(--milesstill-lilac)",
  "--ai-bd": "1px solid rgba(207, 198, 245, 0.45)",
  "--ai-hover": "rgba(255, 255, 255, 0.12)",
} as CSSProperties;

export function Hero({ action }: { action: ReactNode }) {
  // The scene scrolls for ever, so the visitor can stop it (WCAG 2.2.2). It starts moving, as the brand asks.
  const [paused, setPaused] = useState(false);
  const Toggle = paused ? icons.play : icons.pause;
  return (
    <section aria-labelledby="hero-title" className={classes.hero}>
      <div className={classes.scene}>
        <HeroScene paused={paused} />
        <ActionIcon
          variant="outline"
          size="lg"
          radius="xl"
          className={classes.sceneToggle}
          style={toggleOnInk}
          aria-label={paused ? "Play the scene" : "Pause the scene"}
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          <Toggle size={18} color="currentColor" aria-hidden="true" />
        </ActionIcon>
      </div>
      <PageContainer>
        <div className={classes.heroGrid}>
          <div className={classes.heroContent}>
            <Eyebrow tone="lilac">A record of the ordinary miles</Eyebrow>
            <Title id="hero-title" order={1} className={classes.heroTitle}>
              We keep track.
              <br />
              You keep going.
            </Title>
            <p className={classes.heroLead}>
              Miles Still is for the Tuesday five miles in the rain, the long run that went slower than planned, and the
              week nobody sees. It keeps an honest record of what you did and how it felt.
            </p>
            <div className={classes.heroActions}>
              {action}
              <Button component={Link} href="/sign-in/" variant="outline" size="lg" className={classes.cta} style={ghostOnInk}>
                Apply to coach
              </Button>
            </div>
            <p className={classes.heroNote}>Athletes join through a coach&rsquo;s invitation. Coaches apply and are approved.</p>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
