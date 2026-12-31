import type { ReactNode } from "react";
import { IdentityProvider } from "../IdentityProvider";
import type { IdentityPorts } from "../ports";
import { SessionProvider } from "../session";
import { UnitsProvider } from "../UnitsProvider";

/**
 * Storybook decorator: the session and the ports a view reads. Stories pass the in-memory ports (or a
 * variant of them) and the signed-in user the story shows.
 */
export function withIdentity(options: { uid: string; ports: IdentityPorts }) {
  return (Story: () => ReactNode) => (
    <SessionProvider session={{ uid: options.uid }}>
      <IdentityProvider ports={options.ports}>
        <UnitsProvider>
          <Story />
        </UnitsProvider>
      </IdentityProvider>
    </SessionProvider>
  );
}
