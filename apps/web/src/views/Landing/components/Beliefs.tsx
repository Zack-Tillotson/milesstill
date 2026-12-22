import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const beliefs = [
  "Consistency beats the single big day.",
  "Easy days and rest are part of the plan, not a lapse in it.",
  "How a run felt is data, as useful as the distance.",
  "An honest log is worth more than a flattering one.",
  "The people behind you are often what keeps the plan going.",
];

// What we believe (story.md). Violet numerals, a rule between each belief, and no decoration. The list keeps its role,
// because some screen readers drop it once the markers are removed.
export function Beliefs() {
  return (
    <SplitSection titleId="beliefs-title" eyebrow="What we believe" title="Five things we hold to.">
      <ol className={classes.beliefs} role="list">
        {beliefs.map((belief, index) => (
          <li key={belief} className={classes.belief}>
            <span className={classes.beliefNumber}>{String(index + 1).padStart(2, "0")}</span>
            <span className={classes.beliefText}>{belief}</span>
          </li>
        ))}
      </ol>
    </SplitSection>
  );
}
