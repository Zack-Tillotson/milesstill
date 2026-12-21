# @milestill/web

The Next.js app, built as a static export (`output: "export"`) for Firebase Hosting. This folder routes and composes. The business logic and the screens live in the packages.

## Structure

```text
app/                    Routes (the App Router). Each page.tsx is a one-line file that renders a view.
  layout.tsx            Root layout: Mantine, fonts, the auth provider.
  page.tsx              `/`, the public landing page.
  sign-in/              `/sign-in/`
  invite/, race/, coaches/   Public pages reached by link.
  app/                  Everything signed in, under `/app/`.
    layout.tsx          Wraps every /app page in the signed-in shell.
    page.tsx, log/, progress/, ...   One folder per route in the registry.
  firebase.ts           Reads the NEXT_PUBLIC_FIREBASE_* values into the Firebase app.
src/
  auth/                 AuthProvider (auth state and roles), dev-only role override.
  navigation/           The route registry (routes.ts) and the functions that read it.
  views/                Views for this app only: Shell, NotAvailable, Placeholder, Landing, SignIn, Shared.
                        `Home/` is an early view that nothing renders. Remove it when the landing page is final.
next.config.ts          Static export, the Firebase config check, and the packages Next must compile.
```

## Rules for this folder

- A page file imports one view and renders it. It holds no logic.
- Every route is in `src/navigation/routes.ts`. `src/navigation/routes.test.ts` fails if a page file and a registry entry disagree.
- A view for a feature lives in its domain package, not here. Only app-level views (the shell, landing, sign-in) live in `src/views/`.
- Dynamic records are chosen by query parameter, as `docs/high-level-design.md` section 7 describes.
- Set `?roles=coach,athlete` in development to act as another role. It is ignored in production. See `docs/development/feature-guide.md` section 5.

## Commands

```bash
pnpm dev         # http://localhost:3100
pnpm build       # static export to out/
pnpm test        # vitest: the registry and navigation
pnpm typecheck
```

Port 3100 is used because other local projects hold 3000.

Design references: `docs/high-level-design.md` sections 7 and 8, `docs/detailed-design.md` sections 2 and 3.
