# Building a feature

This guide is for anyone adding a feature, whether a person or an agent working in parallel with others. It says where code goes, what is shared, and what "done" means. The design it follows is in `docs/high-level-design.md` section 5 (packages) and section 7 (routes). The repo rules `.claude/rules/` apply throughout.

## 1. Where code goes

Each feature area is a domain package. Its business rules, ports, and view components live there. `apps/web` only routes and composes.

| Concern | Where | Example |
| --- | --- | --- |
| Business rules, types, validation (pure, no I/O) | `packages/<domain>/src/model/` | `training/src/model/logValidation.ts` |
| Ports: the data the domain needs, as interfaces | `packages/<domain>/src/ports.ts` | `training: PlanRepository` |
| In-memory port for tests and Storybook | `packages/<domain>/src/memory/` | `InMemoryPlanRepository` |
| Firebase implementation of a port | `packages/firebase/src/<domain>/` | `firebase/src/training/planRepository.ts` |
| Views (the screens) | `packages/<domain>/src/views/<Name>/<Name>View.tsx` | `training/src/views/WeekPlan/WeekPlanView.tsx` |
| Components and hooks inside one view | `views/<Name>/components/`, `views/<Name>/hooks/` | |
| Route file (one line that renders the view) | `apps/web/app/<path>/page.tsx` | `apps/web/app/app/log/page.tsx` |
| Route registry entry (label, section, nav) | `apps/web/src/navigation/routes.ts` | |
| Shared UI (buttons, cards, icons, theme) | `packages/core` | |
| Shared date and id types | `packages/shared` | |
| Database rules | `database.rules.json`, tested in `packages/firebase/rules/` | |

**Views follow the repo rule** (`use-the-react-view-component-pattern`). The view file is `<Name>View.tsx` at the top of `views/<Name>/`. The package boundary check (`pnpm check:boundaries`) fails if it is not.

**Dependencies between domains** follow `high-level-design.md` section 5. For example, `training` may use `identity` (for the owner's session) and `media` (for photos), but `identity` may not use `training`. The check enforces this.

## 2. Ports, not Firebase

A domain package never imports `firebase`, `next`, or `@milesstill/firebase`. A view reads data through a hook that takes a port from React context:

```text
packages/training/src/views/WeekPlan/WeekPlanView.tsx   -> useWeekPlan()  -> PlanRepository (port)
packages/firebase/src/training/planRepository.ts        -> implements PlanRepository with the database
apps/web/src/...                                        -> provides the Firebase implementation
Storybook (apps/storybook)                              -> provides the in-memory implementation
```

This is what lets a feature be built and tested without the emulator, and shown in Storybook with sample data.

### Wiring a domain (the convention every package follows)

For a domain package `X` (for example `training`):

| File | What it holds |
| --- | --- |
| `packages/X/src/ports.ts` | The interfaces the package needs (for example `PlanRepository`), and one `XPorts` type that groups them. |
| `packages/X/src/memory/` | `createMemoryXPorts(seed?)`: in-memory ports for tests and Storybook. |
| `packages/X/src/XProvider.tsx` | `XProvider({ ports, children })` and `useXPorts()`. Views read ports only through this hook. |
| `packages/firebase/src/X/` | `createXPorts(deps: DataDeps): XPorts`, the Firebase implementation. Uses `deps.db` and `deps.uid`, and `callFunction(deps.app, name, input)` for privileged writes. |
| `apps/web/src/data/DataProviders.tsx` | The one line that mounts `XProvider` with `createXPorts(deps)`. |

Views read the signed-in user with `useSession()` from `@milesstill/identity`. Stories wrap a view in `SessionProvider`, `XProvider` with `createMemoryXPorts(...)`.

A domain's callable functions are typed in `packages/X/src/contracts.ts`: one entry per callable, with its `input` and `output` types. The adapter and `apps/functions` both import that file, so the two sides cannot drift apart. Tests use the same in-memory ports. A view never imports `firebase`, and an adapter never imports a view.

Pages are one line: the route file renders the view. Routes that read query parameters do it in the route file, inside `Suspense`, and pass the value as a prop.

## 3. Pages and query parameters

Routes are static (ADR-003). Dynamic records are picked by a query parameter, listed in the route registry (`query: "w"` means `?w=`). Reading it needs `useSearchParams`, which only works in client code inside a `Suspense` boundary, because the static build has no request to read it from.

Domain packages may not import Next.js, so the route file reads the parameter and passes it to the view as a prop:

```tsx
// apps/web/app/app/log/page.tsx
"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LogView } from "@milesstill/training";

function LogRoute() {
  const workoutId = useSearchParams().get("w") ?? undefined;
  return <LogView workoutId={workoutId} />;
}

export default function Page() {
  return <Suspense fallback={null}><LogRoute /></Suspense>;
}
```

## 4. Shared files: owned by the lead

Several features touch these. Do not change them inside a feature branch without telling the lead, because two changes here collide every time.

- `apps/web/src/navigation/routes.ts` (the route registry). Add your routes, but in your own pull request, and say so.
- `apps/web/src/views/Shell/ShellView.tsx`, `apps/web/src/auth/AuthProvider.tsx`, `apps/web/app/app/layout.tsx`.
- `packages/core` (theme, brand tokens, shared components).
- `packages/shared`, `packages/identity` (the session and the owner check).
- `database.rules.json`, `packages/firebase/src/index.ts`.
- `pnpm-lock.yaml`. Add a dependency only in your own package, with `pnpm add --filter`, and resolve a lockfile conflict by re-running `pnpm install`, never by hand.

## 5. Developing without a second account

Only the owner's account uses the app, so a second account is not needed to see the other side. Two development switches exist, and both last for the tab:

- `?demo=owner` runs demo mode as Alex Chen, the owner, with the demo data. `?demo=off` leaves it.
- `?visitor=1` shows a signed-in account that is not the owner the private-site page, in place of every `/app/` page. The shell shows a "Dev: not the owner" badge while it is on. `?visitor=0` clears it.

```text
http://localhost:3100/app/?demo=owner
http://localhost:3100/app/?visitor=1
```

A production build never reads either switch.

## 6. Definition of done

A feature is done when all of these are true:

1. **Rules have tests** in the domain package (`src/**/*.test.ts`). Pure logic runs without a database.
2. **The view has a story** in Storybook, beside the view, with sample data from the in-memory port. Any shared component it adds to `packages/core` or a domain package has a story too (`.claude/rules/shared-components-have-stories.md`).
3. **Access is tested.** A route the feature adds is in the registry, and `routes.test.ts` passes. The owner check is in the rules, in the callables (`apps/functions/src/policy.ts`) and in the shell. A feature that touches data the rules protect adds rules tests in `packages/firebase`.
4. **Boundaries hold.** `pnpm check:boundaries` passes.
5. **Typecheck and tests pass:** `pnpm typecheck`, `pnpm test`, and `pnpm test:rules` when rules changed.
6. **The design documents are current**, as `.claude/rules/keep-hld-and-dld-current.md` requires. A new route, a view, a dependency, an environment variable, or a decision changes `docs/high-level-design.md` and `docs/detailed-design.md` in the same change. Say which sections changed in the pull request.
7. **`features.json`** shows the requirement's status.
8. **Responsive and accessible.** Athlete screens work at phone width (NFR-006), and meet WCAG 2.1 AA (NFR-002).

The lead runs `pnpm build:hosting` before a merge. It is the check that the static build still works.

## 7. Adding a package

The ten packages in `packages/` exist already: `shared`, `core`, `firebase` (the adapter), and seven domain packages: `identity`, `media`, `wellbeing`, `training`, `messaging`, `race-day` and `garmin`. `packages/coaching` was removed with the coach model (7546891). A new domain needs a decision first (a row in `docs/brand/decisions.md`, and a change to `high-level-design.md` section 5). Then add it to the allowed-dependency table in `scripts/check-boundaries.mjs`, which fails until you do.
