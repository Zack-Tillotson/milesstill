import type { ReactNode } from "react";
import { ShellView } from "../../src/views/Shell/ShellView";

// Every page under /app/ sits inside the signed-in shell: sign-in check, navigation, and role checks.
export default function AppLayout({ children }: { children: ReactNode }) {
  return <ShellView>{children}</ShellView>;
}
