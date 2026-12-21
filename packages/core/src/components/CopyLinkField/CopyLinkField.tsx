"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Group, TextInput, VisuallyHidden } from "@mantine/core";

const COPIED_FOR_MS = 2000;

type Props = {
  label: string;
  value: string;
  /** Shown on the button for two seconds after a successful copy. */
  copiedLabel?: string;
};

// A read-only field with a copy button. If the clipboard is not available, the text is selected so the user can copy it.
export function CopyLinkField({ label, value, copiedLabel = "Copied" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timer.current !== undefined) clearTimeout(timer.current);
    };
  }, []);

  function selectText() {
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  async function copy() {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timer.current !== undefined) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    } catch {
      selectText();
    }
  }

  return (
    <>
      <Group align="flex-end" wrap="nowrap" gap="sm">
        <TextInput
          ref={inputRef}
          label={label}
          value={value}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
          style={{ flex: 1, minWidth: 0 }}
        />
        <Button variant="light" onClick={copy}>
          {copied ? copiedLabel : "Copy"}
        </Button>
      </Group>
      <VisuallyHidden role="status">{copied ? copiedLabel : ""}</VisuallyHidden>
    </>
  );
}
