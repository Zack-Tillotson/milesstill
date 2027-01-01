import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// The runner's own voice in the diary: calm, plain, specific (personality.md, for the runner). The sample is written for
// this page. It is not anyone's entry, and no one is quoted.
export function RunnerVoice() {
  return (
    <SplitSection titleId="voice-title" eyebrow="The voice" title="Plain entries, in the runner's own words.">
      <p className={classes.lead}>
        The check-in is written by the runner, in plain words. An entry says what happened and how it felt. A hard week is recorded
        as a hard week, and nothing is hyped.
      </p>
      <p className={classes.muted}>A sample entry, written for this page. It is not anyone's record.</p>
      <p className={classes.lead}>
        Five miles in the rain, slower than planned. It took more out of me than the number says. Thursday is easy.
      </p>
    </SplitSection>
  );
}
