import { Text } from "@mantine/core";
import type { ReactNode } from "react";

// A short label above a heading. Violet on white, lilac on ink (identity.md, section 2).
export function Eyebrow({ children, tone = "violet" }: { children: ReactNode; tone?: "violet" | "lilac" }) {
  return (
    <Text
      size="sm"
      fw={700}
      tt="uppercase"
      mb="sm"
      style={{ letterSpacing: "0.08em", color: tone === "violet" ? "var(--milesstill-violet)" : "var(--milesstill-lilac)" }}
    >
      {children}
    </Text>
  );
}
