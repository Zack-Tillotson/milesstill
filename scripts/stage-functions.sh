#!/bin/sh
# Stages the bundled Cloud Functions for deploy: dist/functions holds the single bundle (lib/index.js) and a
# standalone package.json with the two runtime dependencies, so the cloud build never sees workspace links.
# Run after the functions build (the predeploy step in firebase.json does both). This is a shell script on
# purpose: the Firebase CLI puts its own packaged binary first on PATH, so `node` is not a usable runtime here.
# Pass --install to also install the runtime packages (npm). The root deploy script does this before the Firebase CLI
# runs: the CLI's packaged Node cannot run npm, so the predeploy step only copies the bundle and keeps what is installed.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="$ROOT/dist/functions"
mkdir -p "$TARGET"
cp "$ROOT/apps/functions/lib/index.js" "$TARGET/index.js"
python3 - "$ROOT/apps/functions/package.json" "$TARGET/package.json" <<'PY'
import json, sys
source = json.load(open(sys.argv[1]))
manifest = {
    "name": "milesstill-functions",
    "private": True,
    "type": "module",
    "main": "index.js",
    "engines": {"node": "24"},
    "dependencies": {
        "firebase-admin": source["dependencies"]["firebase-admin"],
        "firebase-functions": source["dependencies"]["firebase-functions"],
    },
    # firebase-admin reaches jose through jwks-rsa. jose v6 is ES-module only, which the Firebase CLI's analysis
    # (it runs on Node 20) cannot load. jose v5 still ships CommonJS, and the functions run on Node 24 either way.
    "overrides": {"jose": "^5.10.0"},
}
json.dump(manifest, open(sys.argv[2], "w"), indent=2)
open(sys.argv[2], "a").write("\n")
PY
# Deploy-time environment for the functions (GARMIN_ALLOWED_UIDS, GARMIN_KEY_ENCRYPTION_KEY). The Firebase CLI reads
# a .env.<project> file from the deploy folder. It is git-ignored, so the values never enter the repository.
ENV_FILE="$ROOT/apps/functions/.env.miles-still"
if [ -f "$ENV_FILE" ]; then
  cp "$ENV_FILE" "$TARGET/.env.miles-still"
  echo "Staged the deploy environment from apps/functions/.env.miles-still."
else
  echo "No apps/functions/.env.miles-still: Garmin stays disabled in production until it exists."
fi
# Firebase loads the functions from this folder to find them, so it needs its runtime packages installed.
if [ "$1" = "--install" ]; then
  (cd "$TARGET" && npm install --omit=dev --no-audit --no-fund --registry=https://registry.npmjs.org/)
fi
if [ ! -d "$TARGET/node_modules" ]; then
  echo "dist/functions has no node_modules. Run: sh scripts/stage-functions.sh --install" >&2
  exit 1
fi
echo "Staged dist/functions (index.js, package.json and its runtime packages)."
