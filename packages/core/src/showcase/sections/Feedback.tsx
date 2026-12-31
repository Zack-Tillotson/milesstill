import { Alert, Badge, Group, Loader, Notification, Progress, RingProgress, Skeleton, Stack, Text } from "@mantine/core";
import { brandIcon } from "../../icons/brandIcon";
import { CheckCircle as PhCheckCircle, Info as PhInfo, Warning as PhWarning, WarningCircle as PhWarningCircle } from "@phosphor-icons/react";
const CheckCircle = brandIcon(PhCheckCircle);
const Info = brandIcon(PhInfo);
const Warning = brandIcon(PhWarning);
const WarningCircle = brandIcon(PhWarningCircle);
import { Example, Section } from "../Section";

export function Feedback() {
  return (
    <Section
      id="feedback"
      title="6. Feedback and status"
      intro="How the app tells the user what happened. Alert and Notification for messages, Badge for labels, Loader, Progress, and Skeleton for waiting."
      terms={["Alert", "Badge", "color", "variant", "title", "icon", "Loader type", "Progress sections"]}
    >
      <Example label="Alert: color is the status. Uses this app's four status colors, each with an icon.">
        <Stack gap="sm" maw={560}>
          <Alert color="success" title="Logged" icon={<CheckCircle size={20} />}>8.0 km saved to Tuesday.</Alert>
          <Alert color="warning" title="Key expires soon" icon={<Warning size={20} />}>Your Garmin key expires in 6 days.</Alert>
          <Alert color="error" title="Couldn't save" icon={<WarningCircle size={20} />}>Check your connection and try again.</Alert>
          <Alert color="info" title="No plan yet" icon={<Info size={20} />}>Your plan will show here once it is set.</Alert>
        </Stack>
      </Example>

      <Example label='Alert variant="light | filled | outline | default"'>
        <Stack gap="sm" maw={560}>
          <Alert variant="light" color="info" title="light (default)" icon={<Info size={20} />}>The most common choice.</Alert>
          <Alert variant="outline" color="info" title="outline" icon={<Info size={20} />}>A bordered, quieter message.</Alert>
          <Alert variant="filled" color="info" title="filled" icon={<Info size={20} />}>The loudest. Use sparingly.</Alert>
        </Stack>
      </Example>

      <Example label="Notification: the message box used for toasts (shown here as a static component)">
        <Notification title="Comment hidden" color="success" withCloseButton={false} maw={360}>
          Followers can no longer see it.
        </Notification>
      </Example>

      <Example label='Badge: variant="filled | light | outline | dot" and color'>
        <Group>
          <Badge>filled</Badge>
          <Badge variant="light">light</Badge>
          <Badge variant="outline">outline</Badge>
          <Badge variant="dot">dot</Badge>
          <Badge color="success">success</Badge>
          <Badge color="warning" variant="light">warning</Badge>
          <Badge color="error" variant="outline">error</Badge>
          <Badge color="info" variant="dot">info</Badge>
        </Group>
        <Group>
          {(["xs", "sm", "md", "lg", "xl"] as const).map((s) => (
            <Badge key={s} size={s}>{s}</Badge>
          ))}
        </Group>
      </Example>

      <Example label='Loader type="oval | bars | dots"'>
        <Group>
          <Loader type="oval" />
          <Loader type="bars" />
          <Loader type="dots" />
          <Loader size="xl" color="success" />
        </Group>
      </Example>

      <Example label="Progress (value, sections, striped, animated) and RingProgress">
        <Stack gap="sm" maw={480}>
          <Progress value={62} />
          <Progress value={62} size="xl" radius="xl" striped animated />
          <Progress.Root size="xl">
            <Progress.Section value={40} color="success"><Progress.Label>Done</Progress.Label></Progress.Section>
            <Progress.Section value={25} color="warning"><Progress.Label>Partial</Progress.Label></Progress.Section>
            <Progress.Section value={15} color="error"><Progress.Label>Missed</Progress.Label></Progress.Section>
          </Progress.Root>
        </Stack>
        <Group>
          <RingProgress
            size={96}
            thickness={10}
            sections={[{ value: 70, color: "interactive" }]}
            label={<Text ta="center" size="sm" fw={700}>70%</Text>}
          />
        </Group>
      </Example>

      <Example label="Skeleton: a placeholder shape while content loads">
        <Stack gap="xs" maw={420}>
          <Skeleton height={20} width="60%" />
          <Skeleton height={12} />
          <Skeleton height={12} width="80%" />
          <Skeleton height={60} radius="md" />
        </Stack>
      </Example>
    </Section>
  );
}
