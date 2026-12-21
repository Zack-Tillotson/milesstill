"use client";

import { useState, type KeyboardEvent } from "react";
import { TextInput } from "@mantine/core";
import { formatClock, parseDuration } from "../../utils/duration";

type Props = {
  label: string;
  /** Seconds, the stored unit. */
  value: number | null;
  /** Called with seconds. Null when the field is empty. Never called with invalid text. */
  onChange: (seconds: number | null) => void;
  error?: string;
  required?: boolean;
  description?: string;
};

const INVALID_MESSAGE = "Enter a time as h:mm:ss or m:ss, for example 47:10";

// A time input. The athlete types h:mm:ss, m:ss or mm:ss. The text is read on blur or Enter.
export function DurationField({ label, value, onChange, error, required, description }: Props) {
  const [text, setText] = useState(() => (value === null ? "" : formatClock(value)));
  const [invalid, setInvalid] = useState(false);
  // Follow a value changed from outside the field, such as a loaded record or a reset. Done during render, not in an effect.
  const [shownValue, setShownValue] = useState(value);
  if (value !== shownValue) {
    setShownValue(value);
    setText(value === null ? "" : formatClock(value));
    setInvalid(false);
  }

  function commit() {
    const trimmed = text.trim();
    if (trimmed === "") {
      setInvalid(false);
      setText("");
      if (value !== null) onChange(null);
      return;
    }
    const seconds = parseDuration(trimmed);
    if (seconds === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(formatClock(seconds));
    if (seconds !== value) onChange(seconds);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") commit();
  }

  return (
    <TextInput
      label={label}
      description={description}
      required={required}
      placeholder="h:mm:ss"
      value={text}
      onChange={(event) => {
        setText(event.currentTarget.value);
        setInvalid(false);
      }}
      onBlur={commit}
      onKeyDown={onKeyDown}
      error={invalid ? INVALID_MESSAGE : error}
    />
  );
}
