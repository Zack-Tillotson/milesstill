// The notification work for imports (OQ-07). The Garmin import writes the notice through writeNotification.
import type { DateKey } from "@milesstill/shared";
import type { Deps } from "../lib/deps";
import { writeNotification } from "./write";
import { importNotice } from "./texts";

/** Runs added by an import (kind `import`). A single run links to it. */
export async function notifyImported(deps: Pick<Deps, "db" | "now" | "newId">, athleteId: string, created: readonly { id: string; date: DateKey }[]): Promise<void> {
  if (created.length === 0) return;
  const single = created.length === 1 ? created[0] : undefined;
  await writeNotification(
    deps,
    athleteId,
    importNotice({ count: created.length, date: single?.date, logId: single?.id }),
  );
}
