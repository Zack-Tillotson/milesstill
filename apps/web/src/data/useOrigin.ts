"use client";

import { useEffect, useState } from "react";

/** The origin the page is served from, for building absolute links. Empty during prerender, set after mount. */
export function useOrigin(): string {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  return origin;
}
