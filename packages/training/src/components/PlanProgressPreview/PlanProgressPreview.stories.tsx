import { Box } from "@mantine/core";
import { PlanProgressPreview } from "./PlanProgressPreview";

export default {
  title: "Training/Components/PlanProgressPreview",
  component: PlanProgressPreview,
  decorators: [
    (Story: () => React.ReactNode) => (
      <Box maw={720}>
        <Story />
      </Box>
    ),
  ],
};

/** A fixed sample plan, halfway through: the graph and the latest three weeks. Used on the front page. */
export const Default = { args: { unit: "mi" } };

// The sample in kilometers, for a signed-in athlete who chose them. The front page uses miles.
export const Kilometers = { args: { unit: "km" } };
