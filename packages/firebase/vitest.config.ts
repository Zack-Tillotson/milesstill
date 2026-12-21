import { defineConfig } from "vitest/config";

// Unit tests only. The rules tests need the database emulator, so they have their own config.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});
