// Local emulators, for development only. With the switch on, the app talks to the Firebase emulators and never to the
// real project: it uses a fixed demo config (the `demo-` project id keeps the emulators from reaching the real one), so
// the real keys are not needed. A production build never connects them, whatever the switch says.
import type { FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectDatabaseEmulator, getDatabase } from "firebase/database";
import { connectFunctionsEmulator, getFunctions } from "firebase/functions";
import { connectStorageEmulator, getStorage } from "firebase/storage";
import type { FirebaseConfig } from "./config";

/** The ports in firebase.json. */
export const EMULATOR_PORTS = { auth: 9099, database: 9100, storage: 9199, functions: 5101 } as const;
const HOST = "127.0.0.1";

/** The config the app uses with the emulators. The project id starts with `demo-`, so nothing reaches the real project. */
export const EMULATOR_CONFIG: FirebaseConfig = {
  apiKey: "demo-api-key",
  authDomain: "localhost",
  databaseURL: "https://demo-miles-still-default-rtdb.firebaseio.com",
  projectId: "demo-miles-still",
  storageBucket: "demo-miles-still.appspot.com",
  messagingSenderId: "0",
  appId: "demo-app-id",
};

/** Is the emulator switch on? Only outside a production build, and only for the value "1". */
export function emulatorsRequested(input: { nodeEnv: string | undefined; flag: string | undefined }): boolean {
  return input.nodeEnv !== "production" && input.flag?.trim() === "1";
}

const connected = new WeakSet<FirebaseApp>();

/** Points the app's auth, database, storage and functions at the local emulators. Safe to call more than once. */
export function connectEmulators(app: FirebaseApp): void {
  if (connected.has(app)) return;
  connected.add(app);
  connectAuthEmulator(getAuth(app), `http://${HOST}:${EMULATOR_PORTS.auth}`, { disableWarnings: true });
  connectDatabaseEmulator(getDatabase(app), HOST, EMULATOR_PORTS.database);
  connectStorageEmulator(getStorage(app), HOST, EMULATOR_PORTS.storage);
  connectFunctionsEmulator(getFunctions(app), HOST, EMULATOR_PORTS.functions);
}
