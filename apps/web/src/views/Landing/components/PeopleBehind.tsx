import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// The people who follow (D-009): encouragement comes from people, not from the app.
export function PeopleBehind() {
  return (
    <SplitSection titleId="people-title" eyebrow="The people behind you" title="Support keeps the plan going.">
      <p className={classes.lead}>
        Share the race page, and the people who know the runner can follow it. They can read the race and its updates, and leave
        a word of encouragement, with their name on it. The check-ins stay with the runner.
      </p>
      <p className={classes.muted}>
        Often it is that support, more than any single session, that gets a runner to the start line and through to the finish.
      </p>
    </SplitSection>
  );
}
