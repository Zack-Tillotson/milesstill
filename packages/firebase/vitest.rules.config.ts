import { defineConfig } from "vitest/config";

// Run through `pnpm test:rules`, which starts the database emulator first.
export default defineConfig({
  test: { include: ["rules/**/*.test.ts"], testTimeout: 20000, hookTimeout: 30000, fileParallelism: false },
});
