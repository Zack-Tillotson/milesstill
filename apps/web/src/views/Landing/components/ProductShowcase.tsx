import { Stack, Text } from "@mantine/core";
import { FeelingScale, ProductFrame } from "@milesstill/core";
import { PlanProgressPreview, RaceCountdown } from "@milesstill/training";
import { SeverityBadge } from "@milesstill/wellbeing";
import classes from "../Landing.module.css";
import { SplitSection } from "./SplitSection";

const noop = () => undefined;

// Three things the app shows, each with the screen that shows it (D-121): the plan, the diary and the race. Every screen is
// the app's own components with sample data, in miles, and none of it is anyone's record. The frames are pictures: the copy
// says what they show.
export function ProductShowcase() {
  return (
    <>
      <SplitSection id="plan" titleId="plan-title" eyebrow="The plan" title="The plan, week by week.">
        <p className={classes.lead}>The plan runs to race day. The graph compares the distance planned with the distance run. Each week shows how many workouts were completed and how they felt.</p>
        <ProductFrame title="Training" badge="Sample plan" caption="A sample plan, not anyone's data." decorative>
          <PlanProgressPreview unit="mi" />
        </ProductFrame>
      </SplitSection>

      <SplitSection id="diary" titleId="diary-title" eyebrow="The diary" title="A diary for every day.">
        <p className={classes.lead}>One entry a day, with a score from 1 to 10, a few notes, and a photo if you want one. Injuries are recorded in the same diary, so the training and the body stay in one place.</p>
        <ProductFrame title="Diary" badge="Sample" caption="A sample diary entry. Nothing here is saved." decorative>
          <FeelingScale label="How did it feel?" value={6} onChange={noop} />
          <Text size="sm">The legs were heavy for the first mile and loosened up after that. The hills on the way back were hard.</Text>
          <Stack gap="xs">
            <Text fw={600}>Left calf, tender on hills</Text>
            <div>
              <SeverityBadge severity="needs-attention" />
            </div>
          </Stack>
        </ProductFrame>
      </SplitSection>

      <SplitSection id="race" titleId="race-title" eyebrow="The race" title="The race, to the start line.">
        <p className={classes.lead}>The countdown sits at the top of the training page. The race page shows the goal, the check-ins from race day and the comments of the people following. Share the link so they can read it.</p>
        <ProductFrame title="Race" badge="Sample" caption="A sample countdown. Not a real race." decorative>
          <RaceCountdown race={{ name: "Sample race", date: "2027-04-18" }} today="2027-03-07" />
        </ProductFrame>
      </SplitSection>
    </>
  );
}
