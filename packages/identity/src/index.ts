// Public API of @milesstill/identity. See README.md for what this package owns.
export { ROLES, hasAccess, parseRoles, type Role } from "./roles";
export { SessionProvider, useSession, type Session } from "./session";
export {
  AGENT_KEYS_PER_ACCOUNT,
  AGENT_KEY_LIFETIMES_DAYS,
  AGENT_KEY_NAME_MAX,
  AGENT_SCOPES,
  AGENT_SCOPE_INFO,
  DEFAULT_AGENT_KEY_LIFETIME_DAYS,
  agentKeyStatus,
  isAgentScope,
  scopesAllowedFor,
  scopesAreAllowed,
  type AgentKeyStatus,
  type AgentKeySummary,
  type AgentScope,
} from "./model/agentKeys";
export { StaticUnitsProvider, UnitsProvider, useUnits, type Units } from "./UnitsProvider";
export { DEFAULT_PREFERENCES, parsePreferences, type UserPreferences } from "./model/preferences";
export {
  APPLICATION_STATUSES,
  ROLE_GRANTED_ON_APPROVAL,
  USER_STATUSES,
  canDecideApplication,
  canSetUserStatus,
  isUserStatus,
  parseUserStatus,
  type ApplicationDecision,
  type ApplicationStatus,
  type CoachApplication,
  type UserStatus,
} from "./model/records";
export { identityCallableNames, type IdentityCallables } from "./contracts";
export type { IdentityPorts, ProfilePort, PreferencesPort, AgentKeysPort, ApplicationPort, AdminPort, UserSummary, Unsubscribe } from "./ports";
export { IdentityProvider, useIdentityPorts } from "./IdentityProvider";
export { createMemoryIdentityPorts, demoIdentity, type IdentitySeed } from "./memory";
export { SignInView, type SignInViewProps, type SignInStatus } from "./views/SignIn/SignInView";
export { AccountView, type AccountViewProps } from "./views/Account/AccountView";
export { AccountStatusView, type AccountStatusViewProps } from "./views/AccountStatus/AccountStatusView";
export { ApplyCoachView } from "./views/ApplyCoach/ApplyCoachView";
export { AdminApplicationsView } from "./views/AdminApplications/AdminApplicationsView";
export { AdminUsersView } from "./views/AdminUsers/AdminUsersView";
