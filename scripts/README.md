# Scripts

Node scripts that run from the repository root (`pnpm <script>`). They are plain `.mjs` files with no build step.

| File | Run by | What it does |
| --- | --- | --- |
| `assemble-hosting.mjs` | `pnpm build:hosting` | Copies the app (`apps/web/out`) to `dist/hosting/` and Storybook (`apps/storybook/storybook-static`) to `dist/hosting/brand/`. Refuses to continue if Storybook's assets would not load under `/brand/`. |
| `build-app-icons.mjs` | by hand, `node scripts/build-app-icons.mjs` | Renders the install icons (192, 512, maskable) and the Apple icon from `docs/brand/logo/icon-mi-ink.svg`, using the copy of `sharp` that Next.js installs. Run it after the icon changes, and commit the PNGs. |
| `check-boundaries.mjs` | `pnpm check:boundaries`, and at the end of `pnpm test` | Enforces the package dependency rule in `docs/high-level-design.md` section 5. Each package has an allowed list of workspace dependencies in this file, and domain packages may not import Firebase or Next.js. Add a new package here before it can be used. |
| `test-rules.mjs` | `pnpm test:rules` | Finds a JDK 21 or newer, starts the Realtime Database emulator on port 9100 and the Storage emulator on port 9199, runs the database and Storage rules tests, and stops the emulators. |

The root `package.json` lists the scripts. Details of the hosting build are in `docs/high-level-design.md` section 6, and of the rules tests in `docs/detailed-design.md` section 9.
