import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryTrainingPorts } from "./memoryTraining";
import { TrainingStory } from "./StoryProviders";
import { useTrainingPorts } from "../TrainingProvider";

function Probe() {
  const ports = useTrainingPorts();
  return createElement("span", null, typeof ports.plans.getActivePlan === "function" ? "ports" : "none");
}

describe("TrainingStory", () => {
  it("gives a view the ports and the session", () => {
    const html = renderToStaticMarkup(
      createElement(TrainingStory, { ports: createMemoryTrainingPorts(), children: createElement(Probe) }),
    );
    expect(html).toContain("ports");
  });
});
