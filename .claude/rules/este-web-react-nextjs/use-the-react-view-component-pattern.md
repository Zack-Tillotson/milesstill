---

paths:
- "**/*.js"
- "**/*.jsx"
- "**/*.ts"
- "**/*.tsx"

---

> **Enforcement: Recommended** - This rule should be followed. Exceptions are acceptable with good reason.

The top level organization pattern for React components is as "view components". Each view is an isolated feature within the application and is responsible for data fetching, server side rendering, client side rendering, and associated utility functions. Each view encapsulates all related components, hooks, and logic for a specific application section under a path like `/views/[view-name]/`.

Typically view components are React Server Component to maximize performance and handle data fetching. Client-only views are acceptable when server fetched data is not available.

A view directory should contain:
- The main server component for the view.
- Client components for interactive UI.
- Server-side data fetching logic (`queries.ts`).
- Server actions for mutations (`actions.ts`).
- Client-side state hooks (`use*.ts`).
- View-specific UI components not intended for reuse.

```text
/src/views/Dashboard/
  DashboardView.tsx           // ✓ Main server component
  components/
    DashboardChart.tsx       // ✓ Client component
    DashboardWidget.tsx    // ✓ View-specific UI component
  hook/
    useDashboardState.ts   // ✓ Client hook
  queries/
    dashboardQueries.ts    // ✓ Server data fetching
  actions/
    dashboardActions.ts    // ✓ Server actions
```
