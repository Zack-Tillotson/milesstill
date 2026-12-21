import { expect } from "vitest";

/** Asserts that a promise rejects with the given Functions error code. */
export async function expectCode(promise: Promise<unknown>, code: string): Promise<void> {
  await expect(promise).rejects.toMatchObject({ code });
}
