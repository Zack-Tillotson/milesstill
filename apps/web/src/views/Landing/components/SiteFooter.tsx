import { Container, Group, Stack, Text } from "@mantine/core";
import { Wordmark } from "@milestill/core";

// The footer states what the product is, and what it is not. Links to terms and privacy come with those pages.
export function SiteFooter() {
  return (
    <footer style={{ borderTop: "1px solid var(--milestill-rule)" }}>
      <Container size="lg" py="xl">
        <Group justify="space-between" align="flex-end" gap="lg">
          <Stack gap="xs" maw={520}>
            <Wordmark variant="auto" height={24} />
            <Text size="sm" c="dimmed" lh={1.5}>
              Miles Still is a personal, non-commercial app. Payments are handled between coaches and athletes, outside the product.
            </Text>
          </Stack>
          <Text size="sm" fw={600} style={{ color: "var(--milestill-violet)" }}>
            Keep track. Keep going.
          </Text>
        </Group>
      </Container>
    </footer>
  );
}
