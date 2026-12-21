import { Stack, Text, Title } from "@mantine/core";
import type { GarminStatus } from "../../../model/records";
import { formatWhen, reasonOf } from "../../../model/connection";

// The last failure only, as the status record holds it (FR-019). The reason is short, and never a key or a response body.
export function FailuresPanel({ status }: { status: GarminStatus | null }) {
  return (
    <Stack gap="xs" component="section" aria-labelledby="garmin-failures">
      <Title order={2} size="h4" id="garmin-failures">
        Failures
      </Title>
      {status?.lastFailureAt !== undefined ? (
        <Text>
          <Text component="span" fw={600}>
            Last failure:
          </Text>{" "}
          {formatWhen(status.lastFailureAt)}
          {reasonOf(status) ? `. ${reasonOf(status)}` : "."}
        </Text>
      ) : (
        <Text c="dimmed">No failures recorded.</Text>
      )}
    </Stack>
  );
}
