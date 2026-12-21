import { useState } from "react";
import { Anchor, Breadcrumbs, NavLink, Pagination, Stack, Stepper, Tabs, Text } from "@mantine/core";
import { brandIcon } from "../../icons/brandIcon";
import { Calendar as PhCalendar, ChatCircle as PhChatCircle, Flag as PhFlag, Timer as PhTimer } from "@phosphor-icons/react";
const Calendar = brandIcon(PhCalendar);
const ChatCircle = brandIcon(PhChatCircle);
const Flag = brandIcon(PhFlag);
const Timer = brandIcon(PhTimer);
import { Example, Section } from "../Section";

export function Navigation() {
  const [step, setStep] = useState(1);
  return (
    <Section
      id="navigation"
      title="7. Navigation"
      intro="Tabs switch views in place, Breadcrumbs show where you are, NavLink builds a sidebar or menu, Pagination moves through pages, and Stepper shows progress through a flow."
      terms={["Tabs value", "Tabs.Tab", "Tabs.Panel", "NavLink active", "Pagination total", "Stepper active"]}
    >
      <Example label='Tabs: variant="default | outline | pills"'>
        <Stack gap="lg" maw={520}>
          <Tabs defaultValue="week">
            <Tabs.List>
              <Tabs.Tab value="week" leftSection={<Calendar size={16} />}>Week</Tabs.Tab>
              <Tabs.Tab value="log" leftSection={<Timer size={16} />}>Log</Tabs.Tab>
              <Tabs.Tab value="messages" leftSection={<ChatCircle size={16} />}>Messages</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="week" pt="md"><Text size="sm">This week's planned runs.</Text></Tabs.Panel>
            <Tabs.Panel value="log" pt="md"><Text size="sm">Log a run.</Text></Tabs.Panel>
            <Tabs.Panel value="messages" pt="md"><Text size="sm">Talk to your coach.</Text></Tabs.Panel>
          </Tabs>
          <Tabs defaultValue="a" variant="pills">
            <Tabs.List>
              <Tabs.Tab value="a">pills</Tabs.Tab>
              <Tabs.Tab value="b">variant</Tabs.Tab>
            </Tabs.List>
          </Tabs>
          <Tabs defaultValue="a" variant="outline">
            <Tabs.List>
              <Tabs.Tab value="a">outline</Tabs.Tab>
              <Tabs.Tab value="b">variant</Tabs.Tab>
            </Tabs.List>
          </Tabs>
        </Stack>
      </Example>

      <Example label="Breadcrumbs: children are Anchors, with a separator between">
        <Breadcrumbs>
          <Anchor href="#navigation">Athletes</Anchor>
          <Anchor href="#navigation">Sam</Anchor>
          <Text>Week 3</Text>
        </Breadcrumbs>
      </Example>

      <Example label="NavLink: label, description, leftSection, active, children for a nested menu">
        <Stack gap={2} maw={280}>
          <NavLink label="This week" leftSection={<Calendar size={18} />} active />
          <NavLink label="Messages" description="2 new" leftSection={<ChatCircle size={18} />} />
          <NavLink label="Races" leftSection={<Flag size={18} />} defaultOpened>
            <NavLink label="Ridge 50" />
            <NavLink label="Autumn 100" />
          </NavLink>
        </Stack>
      </Example>

      <Example label="Pagination: total, value, onChange">
        <Pagination total={10} defaultValue={3} />
      </Example>

      <Example label="Stepper: active is the current step. Click a step to move.">
        <Stepper active={step} onStepClick={setStep} maw={560}>
          <Stepper.Step label="Plan" description="Coach sets the week" />
          <Stepper.Step label="Log" description="You record the run" />
          <Stepper.Step label="Adjust" description="The plan listens" />
        </Stepper>
      </Example>
    </Section>
  );
}
