"use client";

import { useComputedColorScheme } from "@mantine/core";
import { wordmarkAspect, wordmarkViewBox, wordmarks } from "../../brand/logoData";

export type WordmarkVariant = "onWhite" | "onInk" | "monoInk" | "monoWhite" | "auto";

type Props = {
  /** Which colour set: violet "i" on white, lime "i" on ink, or one colour. "auto" picks white or ink for the colour scheme. */
  variant?: WordmarkVariant;
  /** Height in px. Below 16 px use BrandMark instead (docs/brand/logo.md, minimum size). */
  height?: number;
  title?: string;
};

// The wordmark "miles still" as outlines. The whole "i" takes the brand colour in every version (D-049).
export function Wordmark({ variant = "onWhite", height = 32, title = "Miles Still" }: Props) {
  const scheme = useComputedColorScheme("light");
  const resolved = variant === "auto" ? (scheme === "dark" ? "onInk" : "onWhite") : variant;
  return (
    <svg
      role="img"
      aria-label={title}
      viewBox={wordmarkViewBox}
      height={height}
      width={height * wordmarkAspect}
      style={{ display: "block", flexShrink: 0 }}
    >
      <title>{title}</title>
      {wordmarks[resolved].map((path, index) => (
        <path key={index} d={path.d} fill={path.fill} />
      ))}
    </svg>
  );
}
