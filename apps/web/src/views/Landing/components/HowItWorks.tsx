import { Container, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { icons, type IconName } from "@milestill/core";
import { Eyebrow } from "./Eyebrow";

const steps: { icon: IconName; title: string; body: string }[] = [
  { icon: "plan", title: "Plan", body: "The coach sets the week. Easy days are marked easy." },
  { icon: "log", title: "Log", body: "You record the run and how it felt, in your own words, from 1 to 10." },
  { icon: "sync", title: "Adjust", body: "The plan listens. The honest answer shapes the next week." },
];

// How we work (story.md, D-007). White, with violet icons: one colour per context (identity.md, section 4).
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" style={{ borderTop: "1px solid var(--milestill-rule)" }}>
      <Container size="lg" py={{ base: 64, sm: 96 }}>
        <Stack gap="xl">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <Title id="how-title" order={2} fz={{ base: 32, sm: 44 }} fw={800} lh={1.05} maw={640}>
              A plan that listens.
            </Title>
          </div>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xl">
            {steps.map((step, index) => {
              const Icon = icons[step.icon];
              return (
                <Stack key={step.title} gap="sm">
                  <Icon size={32} weight="duotone" color="var(--milestill-violet)" aria-hidden="true" />
                  <Text size="sm" fw={700} c="dimmed">
                    {String(index + 1).padStart(2, "0")}
                  </Text>
                  <Title order={3} fw={700} fz={20}>
                    {step.title}
                  </Title>
                  <Text lh={1.6}>{step.body}</Text>
                </Stack>
              );
            })}
          </SimpleGrid>
        </Stack>
      </Container>
    </section>
  );
}
