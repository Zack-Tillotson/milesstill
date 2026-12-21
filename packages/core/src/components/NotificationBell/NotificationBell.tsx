"use client";

import type { ReactNode } from "react";
import { ActionIcon, Badge, Button, Menu, Text, VisuallyHidden } from "@mantine/core";
import { icons } from "../../icons";

type Item = {
  id: string;
  title: string;
  body?: string;
  unread?: boolean;
  onSelect?: () => void;
  /** Takes this item off the bell. The item shows a dismiss button when this is given. */
  onDismiss?: () => void;
  /** Where the item goes. Rendered through renderLink when given, otherwise as a plain anchor. */
  href?: string;
};

type Props = {
  /** The number of unread items. The badge is hidden at 0 and reads 99+ above 99. */
  count: number;
  items: Item[];
  /** The accessible name of the bell, for example "Notifications". */
  label: string;
  emptyLabel?: string;
  /** Runs when the menu opens. Use it to load or mark items as seen. */
  onOpen?: () => void;
  /** Lets the app wrap a linked item in its own router link, because core has no router. */
  renderLink?: (props: { href: string; children: ReactNode }) => ReactNode;
  /** Takes every item off the bell. The menu shows a "Clear all" button when this is given and there are items. */
  onClearAll?: () => void;
};

function countText(count: number): string {
  return count > 99 ? "99+" : String(count);
}

// The bell in the app bar. Opens a menu of notifications. Unread items are bold and have a dot.
export function NotificationBell({ count, items, label, emptyLabel = "No notifications", onOpen, renderLink, onClearAll }: Props) {
  const ariaLabel = count > 0 ? `${label}, ${countText(count)} unread` : label;

  return (
    <Menu width={320} position="bottom-end" shadow="md" onOpen={onOpen}>
      <Menu.Target>
        <ActionIcon variant="subtle" size="lg" aria-label={ariaLabel} pos="relative" style={{ overflow: "visible" }}>
          <icons.notification size={22} weight="duotone" aria-hidden="true" />
          {count > 0 ? (
            <Badge
              aria-hidden="true"
              size="xs"
              color="error"
              variant="filled"
              pos="absolute"
              top={-6}
              right={-8}
              style={{ pointerEvents: "none" }}
            >
              {countText(count)}
            </Badge>
          ) : null}
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown maw="calc(100vw - 32px)">
        {items.length === 0 ? (
          <Text size="sm" c="dimmed" p="sm">
            {emptyLabel}
          </Text>
        ) : (
          <>
            {items.map((item) => (
              <NotificationRow key={item.id} item={item} renderLink={renderLink} />
            ))}
            {onClearAll ? (
              <Button variant="subtle" size="compact-sm" fullWidth mt={4} onClick={onClearAll}>
                Clear all
              </Button>
            ) : null}
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

// The item and its dismiss button, side by side. The button is a sibling of the item, not inside it: a button inside a
// menu item or a link is not valid for assistive technology.
function NotificationRow({ item, renderLink }: { item: Item; renderLink?: Props["renderLink"] }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 4 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <NotificationItem item={item} renderLink={renderLink} />
      </div>
      {item.onDismiss ? (
        <ActionIcon variant="subtle" size="md" mt={2} aria-label={`Dismiss: ${item.title}`} onClick={item.onDismiss}>
          <icons.close size={16} aria-hidden="true" />
        </ActionIcon>
      ) : null}
    </div>
  );
}

function NotificationItem({ item, renderLink }: { item: Item; renderLink?: Props["renderLink"] }) {
  const content = (
    <span style={{ display: "flex", gap: 8, alignItems: "flex-start", width: "100%", minWidth: 0 }}>
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          marginTop: 7,
          flexShrink: 0,
          borderRadius: "50%",
          background: item.unread ? "var(--mantine-color-interactive-filled)" : "transparent",
        }}
      />
      <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        <Text component="span" size="sm" fw={item.unread ? 700 : 500} td={item.href ? "underline" : undefined}>
          {item.title}
          {item.unread ? <VisuallyHidden component="span"> (unread)</VisuallyHidden> : null}
        </Text>
        {item.body ? (
          <Text component="span" size="sm" c="dimmed" lineClamp={2}>
            {item.body}
          </Text>
        ) : null}
      </span>
    </span>
  );

  // A linked item is a link, not a menu item: a link inside a menu item is not valid for assistive technology.
  if (item.href) {
    const href = item.href;
    const link = renderLink ? (
      renderLink({ href, children: content })
    ) : (
      <a href={href} style={{ display: "block", color: "inherit", textDecoration: "none", padding: "6px 8px" }}>
        {content}
      </a>
    );
    return <div onClick={item.onSelect}>{link}</div>;
  }

  return (
    <Menu.Item onClick={item.onSelect}>
      {content}
    </Menu.Item>
  );
}
