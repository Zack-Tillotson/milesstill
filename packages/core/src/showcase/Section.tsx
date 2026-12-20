import type { ReactNode } from "react";
import { Code, Divider, Group, Stack, Text, Title } from "@mantine/core";

type SectionProps = {
  id: string;
  title: string;
  /** One or two sentences: what this group is for. */
  intro: string;
  /** The Mantine terms to learn in this section. Shown as code chips. */
  terms: string[];
  children: ReactNode;
};

export function Section({ id, title, intro, terms, children }: SectionProps) {
  return (
    <Stack component="section" id={id} gap="md" pt="xl">
      <Title order={2}>{title}</Title>
      <Text c="dimmed" maw={720}>
        {intro}
      </Text>
      <Group gap="xs">
        <Text size="xs" fw={600} tt="uppercase" c="dimmed">
          Key terms
        </Text>
        {terms.map((term) => (
          <Code key={term}>{term}</Code>
        ))}
      </Group>
      <Stack gap="lg">{children}</Stack>
      <Divider mt="lg" />
    </Stack>
  );
}

type ExampleProps = {
  /** The prop or usage being shown, written as in code. */
  label: string;
  children: ReactNode;
};

export function Example({ label, children }: ExampleProps) {
  return (
    <Stack gap={8}>
      <Text size="xs" c="dimmed" ff="monospace">
        {label}
      </Text>
      {children}
    </Stack>
  );
}
