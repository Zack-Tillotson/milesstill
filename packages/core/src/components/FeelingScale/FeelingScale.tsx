"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { Button, SimpleGrid, Stack, Text } from "@mantine/core";
import { Num } from "../Num/Num";
import { nextRadioIndex } from "../../utils/roving";

const OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
type Option = (typeof OPTIONS)[number];

// What each number means, in words. 5 is a typical day: below it a bad day, above it a good one.
const CAPTIONS: Record<Option, string> = {
  1: "Awful day",
  2: "Very bad day",
  3: "Bad day",
  4: "Below typical",
  5: "Typical day",
  6: "Above typical",
  7: "Good day",
  8: "Very good day",
  9: "Great day",
  10: "Best day",
};

/** "7 · Good day": the number and what it means. Empty before a choice. */
export function feelingCaption(value: number | null): string {
  if (value === null) return "";
  return `${value} · ${CAPTIONS[value as Option]}`;
}

type Props = {
  /** 1 to 10, or null before the athlete chooses. */
  value: number | null;
  onChange: (value: number) => void;
  label?: string;
  error?: string;
};

// How a day or a run felt, from 1 (awful) to 10 (best). 5 is typical, and the scale says so. The chosen number is named in
// words too, so the meaning does not rest on position alone. A radio group: Tab reaches the selection, arrow keys move it.
export function FeelingScale({ value, onChange, label = "How did it feel?", error }: Props) {
  const labelId = useId();
  const hintId = useId();
  const errorId = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // The one option in the tab order: the selection, or the first option when nothing is chosen.
  const tabStop = value === null ? 0 : value - 1;

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = nextRadioIndex(event.key, index, OPTIONS.length);
    if (next === null) return;
    event.preventDefault();
    onChange(OPTIONS[next]);
    buttons.current[next]?.focus();
  }

  return (
    <Stack gap={6}>
      <Text id={labelId} fw={600}>
        {label}
      </Text>
      <Text id={hintId} size="sm" c="dimmed">
        5 is a typical day. Below it is a bad day, above it a good one.
      </Text>
      <SimpleGrid role="radiogroup" aria-labelledby={labelId} aria-describedby={error ? `${hintId} ${errorId}` : hintId} cols={10} spacing={4}>
        {OPTIONS.map((option, index) => {
          const selected = value === option;
          return (
            <Button
              key={option}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              role="radio"
              aria-checked={selected}
              aria-label={`${option}, ${CAPTIONS[option]}`}
              tabIndex={index === tabStop ? 0 : -1}
              variant={selected ? "filled" : option === 5 ? "light" : "default"}
              px={0}
              onClick={() => onChange(option)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <Num>{option}</Num>
            </Button>
          );
        })}
      </SimpleGrid>
      <Text component="div" size="sm" c="dimmed" style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Bad day</span>
        <span>Great day</span>
      </Text>
      {value !== null ? (
        <Text size="sm" fw={600} role="status">
          <Num>{feelingCaption(value)}</Num>
        </Text>
      ) : null}
      {error ? (
        <Text id={errorId} size="sm" c="error">
          {error}
        </Text>
      ) : null}
    </Stack>
  );
}
