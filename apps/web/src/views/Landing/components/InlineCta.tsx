import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";

// A short call to action between sections (D-121). The one action is the same everywhere: log in, or open the app.
export function InlineCta({ action }: { action: ReactNode }) {
  return (
    <section aria-label="Get started" className={`${classes.section} ${classes.divided}`}>
      <PageContainer>
        <div className={classes.inlineCta}>
          <p className={classes.lead}>Your coach sends the invitation. Already have one? Log in to see your plan.</p>
          {action}
        </div>
      </PageContainer>
    </section>
  );
}
