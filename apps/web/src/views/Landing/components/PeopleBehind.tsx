import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// Followers (D-009): encouragement comes from people, not from the app.
export function PeopleBehind() {
  return (
    <SplitSection titleId="people-title" eyebrow="The people behind you" title="Support keeps the plan going.">
      <p className={classes.lead}>
        Share a race page, and the people who know you can follow it on the day. They can read your check-ins and leave a word of
        encouragement, with their name on it.
      </p>
      <p className={classes.muted}>
        Often it is that support, more than any single session, that gets an athlete to the start line and through to the finish.
      </p>
    </SplitSection>
  );
}
