// Firebase web configuration. The values are public by design: they identify the project.
// Security comes from the database rules and from restricting the API key, not from hiding these.

export type FirebaseEnv = {
  NEXT_PUBLIC_FIREBASE_API_KEY?: string;
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?: string;
  NEXT_PUBLIC_FIREBASE_DATABASE_URL?: string;
  NEXT_PUBLIC_FIREBASE_PROJECT_ID?: string;
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?: string;
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?: string;
  NEXT_PUBLIC_FIREBASE_APP_ID?: string;
  NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?: string;
};

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
};

// Required for the app to start. Analytics is not used, so measurementId is optional.
const REQUIRED = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_DATABASE_URL",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

/**
 * Build the Firebase config from an environment object. Fails with the names of every missing
 * variable, so a build with an empty .env.local fails clearly rather than starting with blank values.
 */
export function readFirebaseConfig(env: FirebaseEnv): FirebaseConfig {
  const missing = REQUIRED.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase configuration: ${missing.join(", ")}. Copy apps/web/.env.example to apps/web/.env.local and fill it in.`,
    );
  }
  const measurementId = env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim();
  return {
    apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY!.trim(),
    authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!.trim(),
    databaseURL: env.NEXT_PUBLIC_FIREBASE_DATABASE_URL!.trim(),
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!.trim(),
    storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!.trim(),
    messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!.trim(),
    appId: env.NEXT_PUBLIC_FIREBASE_APP_ID!.trim(),
    ...(measurementId ? { measurementId } : {}),
  };
}
