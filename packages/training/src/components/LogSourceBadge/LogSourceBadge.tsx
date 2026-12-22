"use client";

import { Badge, Group } from "@mantine/core";
import { icons } from "@milesstill/core";
import type { LogSource } from "../../model/records";
import { LOG_SOURCE_LABELS } from "../../model/labels";

type Props = {
  source: LogSource;
  /** An imported run the athlete has changed. */
  edited?: boolean;
};

// Where a run came from. The words say it, so the badge does not rely on colour.
export function LogSourceBadge({ source, edited }: Props) {
  const Icon = source === "garmin" ? icons.garmin : icons.log;
  return (
    <Group gap={6} wrap="wrap">
      <Badge variant="light" color="gray" leftSection={<Icon aria-hidden="true" size={14} weight="duotone" />}>
        {LOG_SOURCE_LABELS[source]}
      </Badge>
      {edited ? (
        <Badge variant="outline" color="gray" leftSection={<icons.edit aria-hidden="true" size={14} weight="duotone" />}>
          Edited
        </Badge>
      ) : null}
    </Group>
  );
}
