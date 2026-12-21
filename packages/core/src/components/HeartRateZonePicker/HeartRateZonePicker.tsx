"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { Box, Button, SimpleGrid, Stack, Text } from "@mantine/core";
import { icons } from "../../icons";
import { shades } from "../../tokens";
import { Num } from "../Num/Num";
import { nextRadioIndex } from "../../utils/roving";

type Zone = 1 | 2 | 3 | 4 | 5;

const ZONES: { zone: Zone; name: string; swatch: string }[] = [
  { zone: 1, name: "Recovery", swatch: shades.interactive[1] },
  { zone: 2, name: "Easy", swatch: shades.interactive[2] },
  { zone: 3, name: "Aerobic", swatch: shades.interactive[3] },
  { zone: 4, name: "Threshold", swatch: shades.interactive[5] },
  { zone: 5, name: "VO2 max", swatch: shades.interactive[7] },
];

type Props = {
  value: Zone | null;
  onChange: (zone: Zone) => void;
  label?: string;
  error?: string;
};

// The five heart rate zones. Each has a name, so colour is never the only cue. The chosen zone has an outline and a check.
export function HeartRateZonePicker({ value, onChange, label = "Heart rate zone", error }: Props) {
  const labelId = useId();
  const errorId = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tabStop = value === null ? 0 : value - 1;

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = nextRadioIndex(event.key, index, ZONES.length);
    if (next === null) return;
    event.preventDefault();
    onChange(ZONES[next].zone);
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
        cols={{ base: 2, xs: 5 }}
        spacing="xs"
      >
        {ZONES.map(({ zone, name, swatch }, index) => {
          const selected = value === zone;
          return (
            <Button
              key={zone}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              role="radio"
              aria-checked={selected}
              tabIndex={index === tabStop ? 0 : -1}
              variant={selected ? "outline" : "default"}
              color={selected ? "interactive" : undefined}
              h="auto"
              py="sm"
              px="xs"
              style={selected ? { boxShadow: "inset 0 0 0 1px var(--mantine-color-interactive-filled)" } : undefined}
              onClick={() => onChange(zone)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <Stack component="span" gap={6} align="center" w="100%">
                <Box aria-hidden="true" w="100%" h={6} style={{ background: swatch, borderRadius: 2 }} />
                <Text component="span" fw={700} size="sm">
                  <Num>Z{zone}</Num>
                  {selected ? <icons.done aria-hidden="true" size={14} weight="duotone" style={{ marginLeft: 4 }} /> : null}
                </Text>
                <Text component="span" size="xs" ta="center">
                  {name}
                </Text>
              </Stack>
            </Button>
          );
        })}
      </SimpleGrid>
      {error ? (
        <Text id={errorId} size="sm" c="error">
          {error}
        </Text>
      ) : null}
    </Stack>
  );
}
