"use client";

import type { ReactNode } from "react";
import { MediaStory } from "@milestill/media";
import { SessionProvider, type Role } from "@milestill/identity";
import { WellbeingProvider } from "../WellbeingProvider";
import type { WellbeingPorts } from "../ports";

/** Wraps a view in the session, the media port and the wellbeing ports, for Storybook and tests. */
export function WellbeingStory({
  ports,
  uid = "athlete-alex",
  roles = ["athlete"],
  children,
}: {
  ports: WellbeingPorts;
  uid?: string;
  roles?: Role[];
  children: ReactNode;
}) {
  return (
    <SessionProvider session={{ uid, roles }}>
      <MediaStory>
        <WellbeingProvider ports={ports}>{children}</WellbeingProvider>
      </MediaStory>
    </SessionProvider>
  );
}
