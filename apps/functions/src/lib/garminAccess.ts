// Only the product owner's athlete account may connect Garmin in the MVP (PRD section 8, RISK-003). The allowed
// accounts are listed in GARMIN_ALLOWED_UIDS. Unset, every account is allowed in the emulator and none in production.
export const GARMIN_ALLOWED_UIDS_ENV = "GARMIN_ALLOWED_UIDS";

export const GARMIN_OWNER_ONLY_MESSAGE = "Garmin import is limited to the owner's account.";

export type GarminEnv = Partial<Record<typeof GARMIN_ALLOWED_UIDS_ENV | "FUNCTIONS_EMULATOR", string | undefined>>;

export function garminConnectAllowed(uid: string, env: GarminEnv): boolean {
  const list = (env[GARMIN_ALLOWED_UIDS_ENV] ?? "").trim();
  if (list === "") return env.FUNCTIONS_EMULATOR === "true";
  return list
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .includes(uid);
}
