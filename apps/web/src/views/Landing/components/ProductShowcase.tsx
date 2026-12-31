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
      <SplitSection id="plan" titleId="plan-title" eyebrow="The plan" title="See the plan, week by week.">
        <p className={classes.lead}>
          The plan runs to race day. The graph sets the distance planned against the distance run, and each week says how many
          workouts were done, and how they felt.
        </p>
        <ProductFrame title="Training" badge="Sample plan" caption="A sample plan, not anyone's data." decorative>
          <PlanProgressPreview unit="mi" />
        </ProductFrame>
      </SplitSection>

      <SplitSection id="diary" titleId="diary-title" eyebrow="The diary" title="Write down how the day felt.">
        <p className={classes.lead}>
          One entry a day: a number from 1 to 10, a few words, and a photo if it helps. An injury goes in the same diary, so the
          training and the body stay in one record.
        </p>
        <ProductFrame title="Diary" badge="Sample" caption="A sample diary entry. Nothing here is saved." decorative>
          <FeelingScale label="How did it feel?" value={6} onChange={noop} />
          <Text size="sm">Legs felt heavy at first, then loosened up. Hills on the way back were hard.</Text>
          <Stack gap="xs">
            <Text fw={600}>Left calf, tender on hills</Text>
            <div>
              <SeverityBadge severity="needs-attention" />
            </div>
          </Stack>
        </ProductFrame>
      </SplitSection>

      <SplitSection id="race" titleId="race-title" eyebrow="The race" title="Follow the race to the start.">
        <p className={classes.lead}>
          The countdown sits at the top of the training page. The race page holds the race, its goal and the check-ins from race
          day. Share the link, and the people who follow can read it and leave a word of encouragement.
        </p>
        <ProductFrame title="Race" badge="Sample" caption="A sample countdown. Not a real race." decorative>
          <RaceCountdown race={{ name: "Sample race", date: "2027-04-18" }} today="2027-03-07" />
        </ProductFrame>
      </SplitSection>
    </>
  );
}
