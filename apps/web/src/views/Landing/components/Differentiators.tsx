import { icons, type IconName } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const items: { icon: IconName; title: string; body: string }[] = [
  { icon: "log", title: "One entry a day", body: "Each day has one entry that records what happened and how it felt." },
  { icon: "race", title: "One plan, one race", body: "The plan ends on race day. Move the race date, and the end of the plan moves with it." },
  { icon: "garmin", title: "Garmin is the source", body: "Runs come from Garmin. Adding a run by hand is for the runs Garmin missed." },
  { icon: "key", title: "Private by default", body: "Only the runner's account can read the check-ins, the injuries and the photos. Followers see the race page and nothing else." },
];

// What sets the product apart, in four plain lines (D-121). No numbers and no comparisons: each line is something the app does.
export function Differentiators() {
  return (
    <SplitSection titleId="different-title" eyebrow="Why it is built this way" title="One race, one check-in a day, kept accurately.">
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
