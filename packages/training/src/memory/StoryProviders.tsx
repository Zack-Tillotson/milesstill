"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "@milesstill/identity";
import { MediaStory } from "@milesstill/media";
import { TrainingProvider } from "../TrainingProvider";
import type { TrainingPorts } from "../ports";

/** Wraps a view in the session and the training ports, for Storybook and tests. */
export function TrainingStory({
  ports,
  uid = "athlete-alex",
  children,
}: {
  ports: TrainingPorts;
  uid?: string;
  children: ReactNode;
}) {
  return (
    <SessionProvider session={{ uid }}>
      <MediaStory>
        <TrainingProvider ports={ports}>{children}</TrainingProvider>
      </MediaStory>
    </SessionProvider>
  );
}
