import { icons, type IconName } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const items: { icon: IconName; title: string; body: string }[] = [
  { icon: "log", title: "One entry a day", body: "The diary has one entry for each day. It holds what happened and how it felt, not a summary written to look good." },
  { icon: "race", title: "One race, one plan", body: "The plan ends on race day. Change the race date, and the end of the plan moves with it." },
  { icon: "garmin", title: "Garmin is the record", body: "Runs import from Garmin. Adding one by hand is the fallback, not the first step." },
  { icon: "key", title: "Private by default", body: "Only the runner's account reads the diary, the injuries and the photos. Followers see the race page, and only what the runner shares on it." },
];

// What sets the product apart, in four plain lines (D-121). No numbers and no comparisons: each line is something the app does.
export function Differentiators() {
  return (
    <SplitSection titleId="different-title" eyebrow="What is different" title="One race, one diary, kept honestly.">
      <ul className={classes.differ} role="list">
        {items.map((item) => {
          const Icon = icons[item.icon];
          return (
            <li key={item.title} className={classes.differItem}>
              <span className={classes.stepIcon}>
                <Icon size={28} weight="duotone" color="var(--milesstill-violet)" aria-hidden="true" />
              </span>
              <div className={classes.stepText}>
                <h3 className={classes.stepTitle}>{item.title}</h3>
                <p className={classes.stepBody}>{item.body}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </SplitSection>
  );
}
