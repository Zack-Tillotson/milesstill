import { icons, type IconName } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const steps: { icon: IconName; title: string; body: string }[] = [
  { icon: "plan", title: "Set the plan", body: "The plan runs from its first week to race day. Easy days are marked as easy, and the race date sets the end." },
  { icon: "garmin", title: "Log the runs", body: "Garmin brings in each run. A run Garmin did not record takes about a minute to add by hand, with how it felt on a scale of 1 to 10." },
  { icon: "log", title: "Check in each day", body: "Each day has one check-in: how it felt, a few notes, and a photo if it helps. Drinks and weight go on the same day, and injuries are reported with the day they started." },
];

// How it works, for one runner's week (D-007, D-121). White, with violet icons: one color per context (identity.md, section 4).
export function HowItWorks() {
  return (
    <SplitSection titleId="how-title" eyebrow="How it works" title="How a week is recorded." divided={false}>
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
