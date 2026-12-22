import Link from "next/link";
import { Button } from "@mantine/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// The route for coaches (D-121). The page speaks to athletes first, so this is one quiet section, with one action.
// Applying needs a sign-in, so the action goes to the sign-in page, and an admin approves every coach.
export function CoachBand() {
  return (
    <SplitSection id="coaches" titleId="coaches-title" eyebrow="For coaches" title="Coaching athletes?">
      <p className={classes.lead}>
        A coach gets a roster, each athlete&rsquo;s plan, every run with its notes, and a flag when an injury needs attention.
        You write the plan, and you reply in a few lines.
      </p>
      <p className={classes.muted}>An admin approves every coach, so the page for your athletes stays small and yours.</p>
      <div>
        <Button component={Link} href="/sign-in/" variant="outline" size="lg">
          Apply to coach
        </Button>
      </div>
    </SplitSection>
  );
}
