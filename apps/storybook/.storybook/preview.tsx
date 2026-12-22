import type { Preview } from "@storybook/react-vite";
import "@mantine/core/styles.css";
import "@fontsource-variable/manrope";
import { MilesStillProvider } from "@milesstill/core";

// Every story renders inside the app's theme. The colour-scheme toolbar switches light and dark.
const preview: Preview = {
  decorators: [
    (Story, context) => {
      const scheme = context.globals.colorScheme === "dark" ? "dark" : "light";
      return (
        <MilesStillProvider forceColorScheme={scheme}>
          <Story />
        </MilesStillProvider>
      );
    },
  ],
  initialGlobals: { colorScheme: "light" },
  globalTypes: {
    colorScheme: {
      description: "Colour scheme",
      toolbar: {
        title: "Colour scheme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
      },
    },
  },
  parameters: {
    options: {
      storySort: {
        order: ["Core", ["Foundation", "Iconography", "Components", "Showcase"], "Identity", "Coaching", "Training", "Messaging", "Media", "Wellbeing", "Garmin", "Race Day"],
      },
    },
    layout: "padded",
    a11y: { test: "error" },
  },
};

export default preview;
