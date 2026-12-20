import { describe, expect, it } from "vitest";
import { readFirebaseConfig, type FirebaseEnv } from "./config";

const full: FirebaseEnv = {
  NEXT_PUBLIC_FIREBASE_API_KEY: "key-123",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "example.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_DATABASE_URL: "https://example-default-rtdb.firebaseio.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "example",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "example.firebasestorage.app",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "123",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:123:web:abc",
  NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: "G-TEST",
};

describe("readFirebaseConfig", () => {
  it("maps every variable to the SDK field", () => {
    const c = readFirebaseConfig(full);
    expect(c).toEqual({
      apiKey: "key-123",
      authDomain: "example.firebaseapp.com",
      databaseURL: "https://example-default-rtdb.firebaseio.com",
      projectId: "example",
      storageBucket: "example.firebasestorage.app",
      messagingSenderId: "123",
      appId: "1:123:web:abc",
      measurementId: "G-TEST",
    });
  });

  it("omits measurementId when it is absent, since analytics is not used", () => {
    const { NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: _, ...rest } = full;
    expect(readFirebaseConfig(rest)).not.toHaveProperty("measurementId");
  });

  it("names every missing required variable", () => {
    expect(() => readFirebaseConfig({ NEXT_PUBLIC_FIREBASE_API_KEY: "k" })).toThrow(
      /NEXT_PUBLIC_FIREBASE_PROJECT_ID.*NEXT_PUBLIC_FIREBASE_APP_ID/,
    );
  });

  it("treats blank values as missing", () => {
    expect(() => readFirebaseConfig({ ...full, NEXT_PUBLIC_FIREBASE_API_KEY: "   " })).toThrow(/NEXT_PUBLIC_FIREBASE_API_KEY/);
  });
});
