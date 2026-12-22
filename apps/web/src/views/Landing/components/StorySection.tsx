import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// The story (story.md). Type layout: white, a heavy statement, and plain sentences.
export function StorySection() {
  return (
    <SplitSection id="story" titleId="story-title" eyebrow="The story" title="Most of running is not the race.">
      <p className={classes.lead}>
        It is the Tuesday eight kilometres in the rain, the long run that goes slower than planned, the week nobody sees.
      </p>
      <p className={classes.lead}>
        Miles Still is for those miles. It keeps a record of what you did and how it felt, honestly, so a hard stretch shows up as a
        stretch, not a failure. The people behind you can see where you are, and cheer you on.
      </p>
      <p className={classes.pull}>There are miles still to go.</p>
    </SplitSection>
  );
}
