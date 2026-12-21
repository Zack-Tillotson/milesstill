import { afterEach, describe, expect, it } from "vitest";
import { deleteApp, getApps, initializeApp } from "firebase-admin/app";
import { adminApp } from "./admin";

afterEach(async () => {
  await Promise.all(getApps().map((app) => deleteApp(app)));
});

describe("adminApp", () => {
  it("creates the default app when none exists", () => {
    const app = adminApp({ projectId: "test-project" });
    expect(app.name).toBe("[DEFAULT]");
  });

  it("returns the same default app on every call", () => {
    expect(adminApp({ projectId: "test-project" })).toBe(adminApp());
  });

  // In production the runtime registers a named app when it verifies a signed-in caller. That must not be
  // mistaken for the default app, or every signed-in callable fails with app/no-app.
  it("still creates the default app when only a named app exists", () => {
    initializeApp({ projectId: "other" }, "internal");
    const app = adminApp({ projectId: "test-project" });
    expect(app.name).toBe("[DEFAULT]");
    expect(getApps().map((a) => a.name).sort()).toEqual(["[DEFAULT]", "internal"]);
  });
});
