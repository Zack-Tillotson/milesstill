"use client";

import type { ReactNode } from "react";
import { SessionProvider, type Role } from "@milesstill/identity";
import { MediaStory } from "@milesstill/media";
import { TrainingProvider } from "../TrainingProvider";
import type { TrainingPorts } from "../ports";

/** Wraps a view in the session and the training ports, for Storybook and tests. */
export function TrainingStory({
  ports,
  uid = "athlete-alex",
  roles = ["athlete"],
  children,
}: {
  ports: TrainingPorts;
  uid?: string;
  roles?: Role[];
  children: ReactNode;
}) {
  return (
    <SessionProvider session={{ uid, roles }}>
      <MediaStory>
        <TrainingProvider ports={ports}>{children}</TrainingProvider>
      </MediaStory>
    </SessionProvider>
  );
}
