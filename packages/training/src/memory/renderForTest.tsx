import type { ReactElement } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { TrainingStory } from "./StoryProviders";
import { createMemoryTrainingPorts } from "./memoryTraining";
import type { TrainingPorts } from "../ports";

/**
 * Renders a view to static markup inside the theme, the session and the training ports (in memory by default).
 * Effects do not run on the server, so this shows the first paint of a view: its loading state or its form.
 */
export function renderForTest(view: ReactElement, ports: TrainingPorts = createMemoryTrainingPorts()): string {
  return renderToStaticMarkup(
    createElement(MilesStillProvider, null, createElement(TrainingStory, { ports, children: view })),
  );
}
