// Small hand-written validators for callable input. Each one throws invalid-argument with a message
// that names the field and never echoes the value (a key or a comment must not appear in logs).
import { isDateKey, type DateKey } from "@milesstill/shared";
import { invalidArgument } from "./errors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORBIDDEN_KEY_CHARACTERS = /[.#$[\]/]/;

export type Obj = Record<string, unknown>;

/** The input must be an object. */
export function requireObject(data: unknown, label = "input"): Obj {
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw invalidArgument(`${label} must be an object.`);
  return data as Obj;
}

/** Input for a callable that takes nothing. Accepts no value, null, or an empty object. */
export function requireNoInput(data: unknown): void {
  if (data === undefined || data === null) return;
  if (typeof data === "object" && !Array.isArray(data) && Object.keys(data as Obj).length === 0) return;
  throw invalidArgument("This call takes no input.");
}

/** A string between `min` and `max` characters after trimming. */
export function requireString(obj: Obj, key: string, options: { min?: number; max: number }): string {
  const value = obj[key];
  const min = options.min ?? 1;
  if (typeof value !== "string") throw invalidArgument(`${key} must be text.`);
  const length = value.trim().length;
  if (length < min) throw invalidArgument(`${key} is required.`);
  if (length > options.max) throw invalidArgument(`${key} must be at most ${options.max} characters.`);
  return value;
}

export function optionalString(obj: Obj, key: string, options: { max: number }): string | undefined {
  if (obj[key] === undefined || obj[key] === null) return undefined;
  return requireString(obj, key, { min: 0, max: options.max });
}

/** An id that becomes a database key: not empty, not longer than 128, and no character that changes a path. */
export function requireId(obj: Obj, key: string): string {
  const value = obj[key];
  if (typeof value !== "string" || value.length === 0 || value.length > 128 || FORBIDDEN_KEY_CHARACTERS.test(value)) {
    throw invalidArgument(`${key} is not a valid id.`);
  }
  return value;
}

export function optionalId(obj: Obj, key: string): string | undefined {
  if (obj[key] === undefined || obj[key] === null) return undefined;
  return requireId(obj, key);
}

/** A UUID v4 link or invitation id, lower or upper case. */
export function requireUuid(obj: Obj, key: string): string {
  const value = obj[key];
  if (typeof value !== "string" || !UUID.test(value)) throw invalidArgument(`${key} is not a valid link.`);
  return value;
}

export function requireDateKey(obj: Obj, key: string): DateKey {
  const value = obj[key];
  if (!isDateKey(value)) throw invalidArgument(`${key} must be a calendar date (YYYY-MM-DD).`);
  return value;
}

export function requireEnum<T extends string>(obj: Obj, key: string, values: readonly T[]): T {
  const value = obj[key];
  if (typeof value !== "string" || !(values as readonly string[]).includes(value)) {
    throw invalidArgument(`${key} must be one of: ${values.join(", ")}.`);
  }
  return value as T;
}

/** One of `values`, or null to clear it, or undefined when it is left out. */
export function nullableEnum<T extends string>(obj: Obj, key: string, values: readonly T[]): T | null | undefined {
  if (obj[key] === undefined) return undefined;
  if (obj[key] === null) return null;
  return requireEnum(obj, key, values);
}

export function requireBoolean(obj: Obj, key: string): boolean {
  if (typeof obj[key] !== "boolean") throw invalidArgument(`${key} must be true or false.`);
  return obj[key] as boolean;
}

export function optionalBoolean(obj: Obj, key: string): boolean | undefined {
  if (obj[key] === undefined || obj[key] === null) return undefined;
  return requireBoolean(obj, key);
}

/** A finite number from `min` up to `max`. */
export function requireNumber(obj: Obj, key: string, options: { min: number; max: number }): number {
  const value = obj[key];
  if (typeof value !== "number" || !Number.isFinite(value)) throw invalidArgument(`${key} must be a number.`);
  if (value < options.min || value > options.max)
    throw invalidArgument(`${key} must be between ${options.min} and ${options.max}.`);
  return value;
}

/** A number within the range, or null to clear it, or undefined when it is left out. */
export function nullableNumber(obj: Obj, key: string, options: { min: number; max: number }): number | null | undefined {
  if (obj[key] === undefined) return undefined;
  if (obj[key] === null) return null;
  return requireNumber(obj, key, options);
}

export function optionalNumber(obj: Obj, key: string, options: { min: number; max: number }): number | undefined {
  if (obj[key] === undefined || obj[key] === null) return undefined;
  return requireNumber(obj, key, options);
}

/** An array of at most `max` items, each checked by `item`. */
export function requireArray<T>(obj: Obj, key: string, options: { max: number }, item: (value: unknown) => T): T[] {
  const value = obj[key];
  if (!Array.isArray(value)) throw invalidArgument(`${key} must be a list.`);
  if (value.length > options.max) throw invalidArgument(`${key} may have at most ${options.max} items.`);
  return value.map((entry) => item(entry));
}
