"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MediaPort } from "./ports";

const MediaContext = createContext<MediaPort | null>(null);

/** Provides the media port to the picker and the gallery below it. The app passes the Firebase port; Storybook passes the memory one. */
export function MediaProvider({ port, children }: { port: MediaPort; children: ReactNode }) {
  return <MediaContext.Provider value={port}>{children}</MediaContext.Provider>;
}

export function useMediaPort(): MediaPort {
  const port = useContext(MediaContext);
  if (!port) throw new Error("useMediaPort must be used inside MediaProvider.");
  return port;
}
