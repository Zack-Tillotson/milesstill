import { Container, Stack, Text, Title } from "@mantine/core";
import { Eyebrow } from "./Eyebrow";

const beliefs = [
  "Consistency beats the single big day.",
  "Easy days and rest are part of the plan, not a lapse in it.",
  "How a run felt is data, as useful as the distance.",
  "An honest log is worth more than a flattering one.",
  "The people behind you are often what keeps the plan going.",
];

// What we believe (story.md). Violet numerals, a rule between each belief, and no decoration.
export function Beliefs() {
  return (
    <section aria-labelledby="beliefs-title" style={{ borderTop: "1px solid var(--milestill-rule)" }}>
      <Container size="sm" py={{ base: 64, sm: 96 }}>
        <Stack gap="lg">
          <div>
            <Eyebrow>What we believe</Eyebrow>
            <Title id="beliefs-title" order={2} fz={{ base: 32, sm: 44 }} fw={800} lh={1.05}>
              Five things we hold to.
            </Title>
          </div>
          <Stack gap={0} component="ol" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {beliefs.map((belief, index) => (
              <li
                key={belief}
                style={{
                  display: "flex",
                  gap: 20,
                  alignItems: "baseline",
                  padding: "20px 0",
                  borderTop: "1px solid var(--milestill-rule)",
                }}
              >
                <Text component="span" fz={20} fw={800} style={{ color: "var(--milestill-violet)", minWidth: 32, fontVariantNumeric: "tabular-nums" }}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <Text component="span" fz={20} fw={600} lh={1.4}>
                  {belief}
                </Text>
              </li>
            ))}
          </Stack>
        </Stack>
      </Container>
    </section>
  );
}
