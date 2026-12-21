import { Button, Drawer, Group, Menu, Modal, Popover, Stack, Text, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { brandIcon } from "../../icons/brandIcon";
import { DownloadSimple as PhDownloadSimple, Gear as PhGear, Trash as PhTrash } from "@phosphor-icons/react";
const DownloadSimple = brandIcon(PhDownloadSimple);
const Gear = brandIcon(PhGear);
const Trash = brandIcon(PhTrash);
import { Example, Section } from "../Section";

export function Overlays() {
  // useDisclosure is a Mantine hook: a boolean plus open, close, and toggle functions.
  const [modalOpened, modal] = useDisclosure(false);
  const [drawerOpened, drawer] = useDisclosure(false);
  return (
    <Section
      id="overlays"
      title="9. Overlays"
      intro="Things that appear on top of the page: Modal and Drawer for focused tasks, Popover and Menu for small panels, Tooltip for a hint. They are controlled: you hold the open state."
      terms={["opened", "onClose", "useDisclosure", "Modal", "Drawer position", "Popover", "Menu", "Tooltip label"]}
    >
      <Example label="Modal: opened, onClose, title. useDisclosure gives you [opened, { open, close, toggle }]">
        <Group>
          <Button onClick={modal.open}>Open modal</Button>
          <Modal opened={modalOpened} onClose={modal.close} title="Delete this run?" centered>
            <Stack>
              <Text size="sm">This removes the run and its feeling score. You can log it again afterwards.</Text>
              <Group justify="flex-end">
                <Button variant="default" onClick={modal.close}>Cancel</Button>
                <Button color="error" onClick={modal.close}>Delete</Button>
              </Group>
            </Stack>
          </Modal>
        </Group>
      </Example>

      <Example label='Drawer: position="left | right | top | bottom"'>
        <Group>
          <Button variant="outline" onClick={drawer.open}>Open drawer</Button>
          <Drawer opened={drawerOpened} onClose={drawer.close} title="Race details" position="right">
            <Text size="sm">A side panel for a longer task. Ridge 50, 12 June.</Text>
          </Drawer>
        </Group>
      </Example>

      <Example label="Popover: Popover.Target and Popover.Dropdown. Tooltip: label">
        <Group>
          <Popover width={260} position="bottom" withArrow shadow="md">
            <Popover.Target>
              <Button variant="light">Open popover</Button>
            </Popover.Target>
            <Popover.Dropdown>
              <Text size="sm">Zone 2 is the easy aerobic zone: you can talk in full sentences.</Text>
            </Popover.Dropdown>
          </Popover>
          <Tooltip label="Opens your Garmin settings">
            <Button variant="default">Hover for a tooltip</Button>
          </Tooltip>
        </Group>
      </Example>

      <Example label="Menu: Menu.Target, Menu.Dropdown, Menu.Item, Menu.Label, Menu.Divider">
        <Menu shadow="md" width={220}>
          <Menu.Target>
            <Button variant="default">Run options</Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>This run</Menu.Label>
            <Menu.Item leftSection={<Gear size={16} />}>Edit</Menu.Item>
            <Menu.Item leftSection={<DownloadSimple size={16} />}>Download file</Menu.Item>
            <Menu.Divider />
            <Menu.Item color="error" leftSection={<Trash size={16} />}>Delete</Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Example>
    </Section>
  );
}
