"use client";

import type { CSSProperties, ReactNode } from "react";
import { Text, type TextProps } from "@mantine/core";

type Props = Omit<TextProps, "children" | "style"> & {
  children: ReactNode;
  style?: CSSProperties;
};

// Every number in the app goes through this. Manrope's default digits are proportional, so
// tabular figures are switched on here so that times and distances line up (D-042).
export function Num({ children, style, ...rest }: Props) {
  return (
    <Text component="span" {...rest} style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {children}
    </Text>
  );
}
