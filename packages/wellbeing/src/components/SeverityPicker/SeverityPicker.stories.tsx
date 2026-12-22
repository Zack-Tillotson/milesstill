import { useState } from "react";
import { Box } from "@mantine/core";
import { SeverityPicker } from "./SeverityPicker";
import type { Severity } from "../../model/records";

function Picker({ initial, error, disabled }: { initial: Severity | null; error?: string; disabled?: boolean }) {
  const [value, setValue] = useState<Severity | null>(initial);
  return (
    <Box maw={390}>
      <SeverityPicker value={value} onChange={setValue} error={error} disabled={disabled} />
    </Box>
  );
}

export default {
  title: "Wellbeing/Components/SeverityPicker",
  component: SeverityPicker,
};

/** Nothing chosen yet. */
export const Empty = { render: () => <Picker initial={null} /> };

export const Chosen = { render: () => <Picker initial="managing" /> };

/** Saving without a choice. */
export const WithError = { render: () => <Picker initial={null} error="Choose how it is now." /> };

export const Disabled = { render: () => <Picker initial="noticed" disabled /> };
