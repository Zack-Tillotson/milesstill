import { Title } from "@mantine/core";
import type { ReactNode } from "react";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";
import { Eyebrow } from "./Eyebrow";

type Props = {
  /** The section's anchor, for links that jump to it. */
  id?: string;
  titleId: string;
  eyebrow: string;
  title: ReactNode;
  /** A rule above the section. The first section after the hero has none. */
  divided?: boolean;
  children: ReactNode;
};

// The shape every content section shares: the eyebrow and heading in a column on the left, the content on the right. On a
// phone they stack. All of them sit on the page column, so the left edges line up.
export function SplitSection({ id, titleId, eyebrow, title, divided = true, children }: Props) {
  return (
    <section id={id} aria-labelledby={titleId} className={`${classes.section} ${divided ? classes.divided : ""}`} style={{ scrollMarginTop: 0 }}>
      <PageContainer>
        <div className={classes.split}>
          <div className={classes.heading}>
            <Eyebrow>{eyebrow}</Eyebrow>
            <Title id={titleId} order={2} className={classes.sectionTitle}>
              {title}
            </Title>
          </div>
          <div className={classes.body}>{children}</div>
        </div>
      </PageContainer>
    </section>
  );
}
