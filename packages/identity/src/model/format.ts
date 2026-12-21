// Dates as people read them: "14 Dec 2026". Shown in the reader's own time zone.
export function formatShortDate(epochMilliseconds: number): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(epochMilliseconds),
  );
}
