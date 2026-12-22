import { Stack, Text } from "@mantine/core";
import { CoachNote, FeelingScale, ProductFrame } from "@milesstill/core";
import { PlanProgressPreview } from "@milesstill/training";
import { SeverityBadge } from "@milesstill/wellbeing";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const noop = () => undefined;

// Three things the product does, each with the screen that does it (D-121). Every screen is the app's own components
// with sample data, in miles, and none of it is anyone's record. The frames are pictures: the copy says what they show.
export function ProductShowcase() {
  return (
    <>
      <SplitSection id="plan" titleId="plan-title" eyebrow="The plan" title="See the plan, week by week.">
        <p className={classes.lead}>
          The graph sets the distance planned against the distance you ran. Under it, each week says how many workouts you
          did, and how the runs felt.
        </p>
        <ProductFrame title="Training" badge="Sample plan" caption="A sample plan, not anyone's data." decorative>
          <PlanProgressPreview unit="mi" />
        </ProductFrame>
      </SplitSection>

      <SplitSection id="check-in" titleId="check-in-title" eyebrow="The check-in" title="Say how the day felt.">
        <p className={classes.lead}>
          After a run, give it a number from 1 to 10 and a few words. Add a photo if it helps. Your coach reads it with the
          run, so the numbers have the story beside them.
        </p>
        <ProductFrame title="Check-in" badge="Sample" caption="A sample check-in. Nothing here is saved." decorative>
          <FeelingScale label="How did it feel?" value={6} onChange={noop} />
          <Text size="sm">Legs felt heavy at first, then loosened up. Hills on the way back were hard.</Text>
        </ProductFrame>
      </SplitSection>

      <SplitSection id="coach" titleId="coach-title" eyebrow="Your coach" title="Your coach sees what you share.">
        <p className={classes.lead}>
          Notes, injuries and photos go to your coach and no one else. An injury that needs attention is flagged on their
          list, so the reply comes before the next hard run.
        </p>
        <ProductFrame title="Athlete" badge="Sample" caption="A sample view of one athlete. Not a real person." decorative>
          <Stack gap="xs">
            <Text fw={600}>Left calf, tender on hills</Text>
            <div>
              <SeverityBadge severity="needs-attention" />
            </div>
          </Stack>
          <CoachNote context="After a hard run">
            Logged. That one took something out of you. Hills on tired legs will. Thursday is easy, and the calf gets checked
            before Saturday.
          </CoachNote>
        </ProductFrame>
      </SplitSection>
    </>
  );
}
