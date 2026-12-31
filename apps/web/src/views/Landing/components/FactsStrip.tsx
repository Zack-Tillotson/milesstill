import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// Proof, as plain facts that can be checked in the app (D-121). There are no ratings, counts or quotes: there are no users
// to quote yet, and the page does not pretend otherwise.
const facts = [
  "Runs come from Garmin, or are added by hand.",
  "Only the runner's account can read the diary, the injuries and the photos.",
  "Photos are resized in your browser, which also removes where they were taken.",
];

export function FactsStrip() {
  return (
    <SplitSection titleId="facts-title" eyebrow="Plain facts" title="What you can check for yourself.">
      <ul className={classes.facts} role="list">
        {facts.map((fact) => (
          <li key={fact} className={classes.fact}>
            {fact}
          </li>
        ))}
      </ul>
    </SplitSection>
  );
}
