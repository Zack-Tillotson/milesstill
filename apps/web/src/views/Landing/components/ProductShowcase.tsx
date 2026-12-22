import { Badge, Text } from "@mantine/core";
import { PlanProgressPreview } from "@milesstill/training";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

// The product, shown: the athlete's Training page with a sample plan, built from the real components. The data is
// invented, and the caption says so.
export function ProductShowcase() {
  return (
    <SplitSection id="plan" titleId="plan-title" eyebrow="See the plan" title="The whole plan, on one page." divided={false}>
      <p className={classes.lead}>
        The graph sets the distance planned against the distance you ran, week by week. Below it, each week says how many workouts
        you did, and how the runs felt.
      </p>
      <div className={classes.frame}>
        <div className={classes.frameBar}>
          <Text fw={700}>Training</Text>
          <Badge variant="light" color="gray">
            Sample plan
          </Badge>
        </div>
        <div className={classes.frameBody}>
          {/* The front page speaks in miles, as the brand does. A signed-in athlete chooses their own unit. */}
          <PlanProgressPreview unit="mi" />
        </div>
      </div>
      <p className={classes.caption}>A sample plan, not anyone&rsquo;s data.</p>
    </SplitSection>
  );
}
