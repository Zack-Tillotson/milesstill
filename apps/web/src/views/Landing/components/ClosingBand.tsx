import Link from "next/link";
import { Button, Title } from "@mantine/core";
import { ghostOnInk } from "@milesstill/core";
import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";

// The closing band repeats the frame: ink, lilac for the tagline, and the promise. No second boom on the page. It offers
// the story page too, except on that page itself.
export function ClosingBand({ action, showWhy = true }: { action: ReactNode; showWhy?: boolean }) {
  return (
    <section aria-labelledby="closing-title" className={classes.closing}>
      <PageContainer>
        <div className={classes.closingInner}>
          <Title id="closing-title" order={2} className={classes.closingTitle}>
            There are miles still to go.
          </Title>
          <p className={classes.closingLead}>The plan and the check-in are waiting in the app.</p>
          <div className={classes.heroActions}>
            {action}
            {showWhy ? (
              <Button component={Link} href="/why-miles-still/" variant="outline" size="lg" className={classes.cta} style={ghostOnInk}>
                Why Miles Still
              </Button>
            ) : null}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
