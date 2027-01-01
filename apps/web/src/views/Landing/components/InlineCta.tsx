import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";

// A short call to action between sections (D-121). The one action is the same everywhere: open the app.
export function InlineCta({ action }: { action: ReactNode }) {
  return (
    <section aria-label="Get started" className={`${classes.section} ${classes.divided}`}>
      <PageContainer>
        <div className={classes.inlineCta}>
          <p className={classes.lead}>Open the app to see this week's plan and check-in.</p>
          {action}
        </div>
      </PageContainer>
    </section>
  );
}
