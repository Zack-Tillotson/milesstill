"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { Button, SimpleGrid, Stack, Text } from "@mantine/core";
import { Num } from "../Num/Num";
import { nextRadioIndex } from "../../utils/roving";

const OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

type Props = {
  /** 1 to 10, or null before the athlete chooses. */
  value: number | null;
  onChange: (value: number) => void;
  label?: string;
  error?: string;
};

// How hard a run felt, from 1 (easy) to 10 (hard). A radio group: Tab reaches the selection, arrow keys move it.
export function FeelingScale({ value, onChange, label = "How did it feel?", error }: Props) {
  const labelId = useId();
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
      <SimpleGrid
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        cols={{ base: 5, xs: 10 }}
        spacing={6}
      >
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
              tabIndex={index === tabStop ? 0 : -1}
              variant={selected ? "filled" : "default"}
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
        <span>Easy</span>
        <span>Hard</span>
      </Text>
      {error ? (
        <Text id={errorId} size="sm" c="error">
          {error}
        </Text>
      ) : null}
    </Stack>
  );
}
