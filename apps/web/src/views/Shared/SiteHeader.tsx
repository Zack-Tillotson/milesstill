"use client";

import Link from "next/link";
import { Button } from "@mantine/core";
import { Wordmark, ghostOnInk } from "@milesstill/core";
import { useAuth } from "../../auth/AuthProvider";
import { PageContainer } from "./PageContainer";

type Props = {
  /** "ink" sits on an ink band (the front page); "light" is the default for every other public page. */
  tone?: "light" | "ink";
};

// The header on public pages. Signed in: an Open app button. Otherwise: a Log in button, which is never disabled, so
// it works before the sign-in state is known.
export function SiteHeader({ tone = "light" }: Props) {
  const { status } = useAuth();
  const ink = tone === "ink";
  return (
    <header
      style={{
        background: ink ? "var(--milesstill-ink)" : undefined,
        borderBottom: `1px solid ${ink ? "var(--milesstill-ink-rule)" : "var(--milesstill-rule)"}`,
      }}
    >
      <PageContainer>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBlock: 12 }}>
          <Link href="/" aria-label="Miles Still, home" style={{ display: "block", lineHeight: 0 }}>
            <Wordmark variant={ink ? "onInk" : "auto"} height={32} />
          </Link>
          {status === "signed-in" ? (
            <Button component={Link} href="/app/">
              Open app
            </Button>
          ) : (
            <Button component={Link} href="/sign-in/" variant="outline" style={ink ? ghostOnInk : undefined}>
              Log in
            </Button>
          )}
        </div>
      </PageContainer>
    </header>
  );
}
