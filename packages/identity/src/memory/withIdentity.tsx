import type { ReactNode } from "react";
import { IdentityProvider } from "../IdentityProvider";
import type { IdentityPorts } from "../ports";
import type { Role } from "../roles";
import { SessionProvider } from "../session";
import { UnitsProvider } from "../UnitsProvider";

/**
 * Storybook decorator: the session and the ports a view reads. Stories pass the in-memory ports (or a
 * variant of them) and the signed-in user and roles the story shows.
 */
export function withIdentity(options: { uid: string; roles: Role[]; ports: IdentityPorts }) {
  return (Story: () => ReactNode) => (
    <SessionProvider session={{ uid: options.uid, roles: options.roles }}>
      <IdentityProvider ports={options.ports}>
        <UnitsProvider>
          <Story />
        </UnitsProvider>
      </IdentityProvider>
    </SessionProvider>
  );
}
