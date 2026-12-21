"use client";

import Link from "next/link";
import { Button, Container, Group } from "@mantine/core";
import { Wordmark } from "@milestill/core";
import type { CSSProperties } from "react";
import { useAuth } from "../../auth/AuthProvider";

type Props = {
  /** "ink" sits on an ink band (the front page); "light" is the default for every other public page. */
  tone?: "light" | "ink";
};

// A white outline button for ink surfaces. The filled action stays the interactive blue.
const ghostOnInk = {
  "--button-color": "#FFFFFF",
  "--button-bd": "1px solid #FFFFFF",
  "--button-hover": "rgba(255, 255, 255, 0.12)",
} as CSSProperties;

// The header on public pages. Signed out: a Log in button. Signed in: an Open app button.
export function SiteHeader({ tone = "light" }: Props) {
  const { status } = useAuth();
  const ink = tone === "ink";
  return (
    <header
      style={{
        background: ink ? "var(--milestill-ink)" : undefined,
        borderBottom: ink ? "1px solid rgba(207, 198, 245, 0.18)" : "1px solid var(--milestill-rule)",
      }}
    >
      <Container size="lg" py="sm">
        <Group justify="space-between">
          <Link href="/" aria-label="Miles Still, home" style={{ display: "block", lineHeight: 0 }}>
            <Wordmark variant={ink ? "onInk" : "auto"} height={32} />
          </Link>
          {status === "signed-in" ? (
            <Button component={Link} href="/app/">Open app</Button>
          ) : (
            <Button component={Link} href="/sign-in/" variant="outline" disabled={status === "loading"} style={ink ? ghostOnInk : undefined}>
              Log in
            </Button>
          )}
        </Group>
      </Container>
    </header>
  );
}
