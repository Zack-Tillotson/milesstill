// Run the database and Storage rules tests against the Realtime Database and Storage emulators.
// firebase-tools needs Java 21 or newer, so this finds one and gives it to the emulator only.
// The tests run with the normal Node. `firebase emulators:exec` is not used, because it puts its own
// bundled Node first on the path, and that Node cannot load the test runner.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const PORT = process.env.FIREBASE_DATABASE_EMULATOR_PORT ?? "9100";
const STORAGE_PORT = process.env.FIREBASE_STORAGE_EMULATOR_PORT ?? "9199";

function javaMajor(home) {
  const r = spawnSync(join(home, "bin", "java"), ["-version"], { encoding: "utf-8" });
  const m = /version "(\d+)/.exec(r.stderr ?? "");
  return m ? Number(m[1]) : 0;
}

function findJdk() {
  const candidates = [];
  if (process.env.JAVA_HOME) candidates.push(process.env.JAVA_HOME);
  const jdks = join(homedir(), ".jdks");
  if (existsSync(jdks)) {
    for (const name of readdirSync(jdks).sort().reverse()) candidates.push(join(jdks, name, "Contents", "Home"), join(jdks, name));
  }
  const r = spawnSync("/usr/libexec/java_home", ["-v", "21+"], { encoding: "utf-8" });
  if (r.status === 0) candidates.push(r.stdout.trim());
  return candidates.find((c) => existsSync(join(c, "bin", "java")) && javaMajor(c) >= 21);
}

const jdk = findJdk();
if (!jdk) {
  console.error("The rules tests need Java 21 or newer, and none was found. Install a JDK 21 and set JAVA_HOME, or put it in ~/.jdks/.");
  process.exit(1);
}
console.log(`Starting the database emulator on port ${PORT} and the Storage emulator on port ${STORAGE_PORT}, with Java at ${jdk}`);

const emulator = spawn(
  "firebase",
  ["emulators:start", "--only", "database,storage", "--project", "demo-miles-still"],
  { env: { ...process.env, JAVA_HOME: jdk, PATH: `${join(jdk, "bin")}:${process.env.PATH}` }, stdio: ["ignore", "pipe", "pipe"] },
);

let output = "";
const ready = new Promise((resolve, reject) => {
  const onData = (chunk) => {
    output += chunk.toString();
    if (output.includes("All emulators ready")) resolve();
  };
  emulator.stdout.on("data", onData);
  emulator.stderr.on("data", onData);
  emulator.on("exit", (code) => reject(new Error(`The emulator exited before it was ready (code ${code}).\n${output.slice(-800)}`)));
  setTimeout(() => reject(new Error(`The emulator was not ready after 120 seconds.\n${output.slice(-800)}`)), 120_000);
});

let status = 1;
try {
  await ready;
  const tests = spawnSync("pnpm", ["--filter", "@milesstill/firebase", "run", "test:rules:run"], {
    stdio: "inherit",
    env: { ...process.env, FIREBASE_DATABASE_EMULATOR_HOST: `127.0.0.1:${PORT}`, FIREBASE_STORAGE_EMULATOR_HOST: `127.0.0.1:${STORAGE_PORT}` },
  });
  status = tests.status ?? 1;
} catch (err) {
  console.error(err.message);
} finally {
  emulator.kill("SIGTERM");
  // The emulator starts a Java child; stop it too, so no port is left held.
  spawnSync("pkill", ["-f", "firebase-database-emulator"]);
}
process.exit(status);
