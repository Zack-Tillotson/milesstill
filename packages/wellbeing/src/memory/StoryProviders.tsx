"use client";

import type { ReactNode } from "react";
import { MediaStory } from "@milesstill/media";
import { SessionProvider } from "@milesstill/identity";
import { WellbeingProvider } from "../WellbeingProvider";
import type { WellbeingPorts } from "../ports";

/** Wraps a view in the session, the media port and the wellbeing ports, for Storybook and tests. */
export function WellbeingStory({
  ports,
  uid = "athlete-alex",
  children,
}: {
  ports: WellbeingPorts;
  uid?: string;
  children: ReactNode;
}) {
  return (
    <SessionProvider session={{ uid }}>
      <MediaStory>
        <WellbeingProvider ports={ports}>{children}</WellbeingProvider>
      </MediaStory>
    </SessionProvider>
  );
}
