import { Box } from "@mantine/core";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { RaceCountdown } from "./RaceCountdown";

const today = dateKeyOf(new Date());

export default {
  title: "Training/Components/RaceCountdown",
  component: RaceCountdown,
  args: { today },
  decorators: [
    (Story: () => React.ReactNode) => (
      <Box maw={520}>
        <Story />
      </Box>
    ),
  ],
};

/** Three weeks out: the days left, and the race's date. */
export const Upcoming = { args: { race: { name: "Coastal Marathon", date: addDays(today, 21) } } };

/** The day before the race. */
export const Tomorrow = { args: { race: { name: "Coastal Marathon", date: addDays(today, 1) } } };

/** The race is today. */
export const RaceDay = { args: { race: { name: "Coastal Marathon", date: today } } };

/** The day has passed. The count says how long ago it was. */
export const Past = { args: { race: { name: "Coastal Marathon", date: addDays(today, -4) } } };

/** No race saved yet. */
export const NoRace = { args: { race: null } };
