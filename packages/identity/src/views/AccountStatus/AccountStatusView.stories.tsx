import { AccountStatusView } from "./AccountStatusView";

export default {
  title: "Identity/Views/AccountStatus",
  component: AccountStatusView,
  args: { state: "pending", onSignOut: () => undefined },
};

export const PendingApplication = {
  args: { state: "pending" },
};

export const Suspended = {
  args: { state: "suspended" },
};
