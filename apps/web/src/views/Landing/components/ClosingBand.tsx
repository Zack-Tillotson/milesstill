import { Title } from "@mantine/core";
import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";

// The closing band repeats the frame: ink, lilac for the tagline, and the promise. No second boom on the page.
export function ClosingBand({ action }: { action: ReactNode }) {
  return (
    <section aria-labelledby="closing-title" className={classes.closing}>
      <PageContainer>
        <div className={classes.closingInner}>
          <Title id="closing-title" order={2} className={classes.closingTitle}>
            There are miles still to go.
          </Title>
          <p className={classes.closingLead}>We keep track. You keep going.</p>
          {action}
        </div>
      </PageContainer>
    </section>
  );
}
