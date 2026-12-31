import { icons, type IconName } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const steps: { icon: IconName; title: string; body: string }[] = [
  { icon: "plan", title: "One plan, to race day", body: "The plan runs from the first week to the race. Easy days are marked easy, and the race date closes it." },
  { icon: "garmin", title: "Runs arrive, or go in by hand", body: "Runs come from Garmin. A run Garmin missed takes a minute to add. Say how it felt, from 1 to 10." },
  { icon: "log", title: "The diary keeps the day", body: "One entry a day: how it felt, a few words, and a photo if it helps. Injuries are noted in the diary, with the day they started." },
];

// How it works, for one runner's week (D-007, D-121). White, with violet icons: one color per context (identity.md, section 4).
export function HowItWorks() {
  return (
    <SplitSection titleId="how-title" eyebrow="How it works" title="Three steps, one race." divided={false}>
      <ol className={classes.steps} role="list">
        {steps.map((step, index) => {
          const Icon = icons[step.icon];
          return (
            <li key={step.title} className={classes.step}>
              <span className={classes.stepIcon}>
                <Icon size={32} weight="duotone" color="var(--milesstill-violet)" aria-hidden="true" />
              </span>
              <div className={classes.stepText}>
                <h3 className={classes.stepTitle}>
                  <span className={classes.stepNumber}>{String(index + 1).padStart(2, "0")}</span>
                  {step.title}
                </h3>
                <p className={classes.stepBody}>{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </SplitSection>
  );
}
