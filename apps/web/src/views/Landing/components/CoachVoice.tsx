import { CoachNote } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// The coach's voice (personality.md): calm, plain, specific. The sample is one of the agreed voice samples.
export function CoachVoice() {
  return (
    <SplitSection titleId="voice-title" eyebrow="Your coach" title="Plain notes, from someone who has been there.">
      <p className={classes.lead}>
        Your coach reads the whole picture: the week, the runs, how they felt. The advice is short, and it names the next useful
        step. Nothing is hyped, and a hard week is never a failure.
      </p>
      <CoachNote context="After a hard run">
        Logged. That one took something out of you. Hills on tired legs will. Thursday is easy.
      </CoachNote>
    </SplitSection>
  );
}
