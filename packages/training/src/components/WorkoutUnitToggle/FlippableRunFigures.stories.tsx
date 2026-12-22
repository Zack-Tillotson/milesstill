import { MilesStillProvider } from "@milesstill/core";
import { FlippableRunFigures } from "./FlippableRunFigures";

export default {
  title: "Training/Components/FlippableRunFigures",
  component: FlippableRunFigures,
  args: { distanceMetres: 12_874.75, durationSeconds: 3_780, zone: 2 },
  decorators: [(Story: () => React.ReactNode) => <MilesStillProvider><Story /></MilesStillProvider>],
};

// A run in the viewer's unit. The link beneath it flips this run only, and reads back the same way.
export const Default = {};
