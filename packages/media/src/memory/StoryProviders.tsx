"use client";

import type { ReactNode } from "react";
import { MediaProvider } from "../MediaProvider";
import type { MediaPort } from "../ports";
import { createMemoryMediaPorts } from "./createMemoryMediaPorts";

/** Wraps a component in the media port, for Storybook and tests. */
export function MediaStory({ port, children }: { port?: MediaPort; children: ReactNode }) {
  return <MediaProvider port={port ?? createMemoryMediaPorts()}>{children}</MediaProvider>;
}
