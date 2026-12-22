import { icons, type IconName } from "@milesstill/core";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const items: { icon: IconName; title: string; body: string }[] = [
  { icon: "coach", title: "A coach writes the plan", body: "Not an algorithm. The plan changes when your coach changes it." },
  { icon: "garmin", title: "Garmin is the record", body: "Runs import from Garmin. Adding one by hand is the fallback, not the first step." },
  { icon: "key", title: "Private by default", body: "Notes, injuries and photos are seen by you and your coach, and no one else." },
  { icon: "distance", title: "Miles first", body: "Distances show in miles. Choose kilometers in your account, or for one workout at a time." },
];

// What sets the product apart, in four plain lines (D-121). No numbers and no comparisons: each line is something the app does.
export function Differentiators() {
  return (
    <SplitSection titleId="different-title" eyebrow="What is different" title="A plan from a person, a record you can trust.">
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
