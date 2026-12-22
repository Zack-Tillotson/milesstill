"use client";

import type { ReactNode } from "react";
import { MilesStillProvider } from "@milesstill/core";
import { AuthProvider } from "./auth/AuthProvider";
import { DataProviders } from "./data/DataProviders";

// Every provider the app needs, in one client component. The root layout (a server component) renders this, so the
// server never evaluates the core package's icon set (a client-only library) during the server render.
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MilesStillProvider>
      <AuthProvider>
        <DataProviders>{children}</DataProviders>
      </AuthProvider>
    </MilesStillProvider>
  );
}
