import { EMULATOR_CONFIG, connectEmulators, emulatorsRequested, getFirebaseApp, readFirebaseConfig } from "@milesstill/firebase";

// Next.js inlines NEXT_PUBLIC_* values at build time only when each one is read as a literal
// property access, so every variable is named here explicitly.
const env = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_DATABASE_URL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Development only: NEXT_PUBLIC_FIREBASE_EMULATORS=1 points the app at the local emulators and never at the real project.
// A production build ignores it (see packages/firebase/src/emulators.ts).
const emulators = emulatorsRequested({ nodeEnv: process.env.NODE_ENV, flag: process.env.NEXT_PUBLIC_FIREBASE_EMULATORS });

/** The Firebase app for this build. Config is read from .env.local (or the build environment). */
export function firebaseApp() {
  if (emulators) {
    const app = getFirebaseApp(EMULATOR_CONFIG);
    connectEmulators(app);
    return app;
  }
  return getFirebaseApp(readFirebaseConfig(env));
}
