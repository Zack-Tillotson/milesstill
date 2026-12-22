import { Container } from "@mantine/core";
import type { ReactNode } from "react";

/** The width of the public pages' column. The header, every section and the footer share it, so their left edges line up. */
export const PAGE_WIDTH = 1140;

// One column for the public pages: 1140 px wide, with a 16 px gutter on a phone and 24 px from 768 px.
export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <Container size={PAGE_WIDTH} px={{ base: 16, sm: 24 }}>
      {children}
    </Container>
  );
}
