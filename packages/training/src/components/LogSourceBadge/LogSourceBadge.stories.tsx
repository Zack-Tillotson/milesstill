import { LogSourceBadge } from "./LogSourceBadge";

const meta = {
  title: "Training/Components/LogSourceBadge",
  component: LogSourceBadge,
  args: { source: "manual" },
};

export default meta;

export const LoggedByAthlete = {};

export const GarminImport = {
  args: { source: "garmin" },
};

export const GarminImportEdited = {
  args: { source: "garmin", edited: true },
};
