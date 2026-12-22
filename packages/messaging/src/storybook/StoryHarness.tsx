import { useState, type ReactNode } from "react";
import { SessionProvider, type Role } from "@milesstill/identity";
import { MediaStory } from "@milesstill/media";
import { MessagingProvider } from "../MessagingProvider";
import { createMemoryMessagingPorts } from "../memory/createMemoryMessagingPorts";
import type { MessagingSeed } from "../memory/demo";

type Props = {
  /** The signed-in user the story plays. Sends and comments are written as this user. */
  uid: string;
  roles: readonly Role[];
  /** The memory data. Anything left out is the demo. */
  seed?: Partial<MessagingSeed>;
  children: ReactNode;
};

// Stories only: a signed-in session and in-memory messaging ports, created once per story.
export function StoryHarness({ uid, roles, seed, children }: Props) {
  const [ports] = useState(() => createMemoryMessagingPorts({ ...seed, currentUserId: uid }));
  return (
    <SessionProvider session={{ uid, roles }}>
      <MediaStory>
        <MessagingProvider ports={ports}>{children}</MessagingProvider>
      </MediaStory>
    </SessionProvider>
  );
}
