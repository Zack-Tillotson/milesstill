// Public API of @milestill/identity. See README.md for what this package owns.
export { ROLES, hasAccess, parseRoles, type Role } from "./roles";
export { SessionProvider, useSession, type Session } from "./session";
export {
  APPLICATION_STATUSES,
  ROLE_GRANTED_ON_APPROVAL,
  USER_STATUSES,
  canDecideApplication,
  canSetUserStatus,
  isUserStatus,
  type ApplicationDecision,
  type ApplicationStatus,
  type CoachApplication,
  type UserStatus,
} from "./model/records";
export { identityCallableNames, type IdentityCallables } from "./contracts";
