import type { NextConfig } from "next";
// The config subpath has no React or domain code, so the config loader can read it.
import { readFirebaseConfig } from "@milesstill/firebase/config";

// Fail the build before anything is compiled if the Firebase config is missing or blank.
// Next.js loads .env.local before it reads this file, so the values are already set here.
// With the emulator switch on (development only), the app uses the emulators' demo config, so the real settings are not needed.
const emulators = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_FIREBASE_EMULATORS?.trim() === "1";
if (!emulators) readFirebaseConfig({
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_DATABASE_URL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});

// Static export: the built app is plain files for Firebase Hosting (ADR-003).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // Every workspace package ships TypeScript source, so Next compiles it.
  transpilePackages: [
    "@milesstill/core",
    "@milesstill/firebase",
    "@milesstill/shared",
    "@milesstill/identity",
    "@milesstill/training",
    "@milesstill/messaging",
    "@milesstill/media",
    "@milesstill/wellbeing",
    "@milesstill/garmin",
    "@milesstill/race-day",
  ],
  images: { unoptimized: true },
};

export default nextConfig;
