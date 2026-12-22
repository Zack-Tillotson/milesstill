import { icons, type IconName } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const steps: { icon: IconName; title: string; body: string }[] = [
  { icon: "plan", title: "Plan", body: "The coach sets the week. Easy days are marked easy." },
  { icon: "log", title: "Log", body: "You record the run and how it felt, in your own words, from 1 to 10." },
  { icon: "sync", title: "Adjust", body: "The plan listens. The honest answer shapes the next week." },
];

// How we work (story.md, D-007). White, with violet icons: one colour per context (identity.md, section 4).
export function HowItWorks() {
  return (
    <SplitSection titleId="how-title" eyebrow="How it works" title="A plan that listens.">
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
