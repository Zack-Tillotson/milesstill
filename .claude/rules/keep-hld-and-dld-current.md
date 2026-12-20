---

paths:
- "**/apps/**/*.tsx"
- "**/apps/**/*.ts"
- "**/src/**/*.ts"
- "**/docs/**/*"

---

> **Enforcement: Mandatory** - Non-compliance requires justification.

The living design documents are the High-Level Design (HLD) and the Detailed Level Design (DLD). They live in this repository, under `docs/`:

- `docs/high-level-design.md`
- `docs/detailed-design.md`
- `docs/features.json`

Copies of these files anywhere else are not sources. Do not edit them, and do not take anything from them as current.

## The rule

A change to the app and its design documents land in the same pull request. If the code changes and the docs do not, the change is not finished.

Update the docs when a change touches any of these:

| Change | Sections to update |
| --- | --- |
| A view, a route, or the navigation (header, footer) | HLD: views and navigation. DLD: the view table and navigation. `features.json`. |
| A content module, its schema, or the content it holds | DLD: content modules and schemas. HLD: domain model, if the model changes. |
| A validation rule (content checks, tests that enforce a rule) | DLD: the validation section. |
| Analytics (Umami) events or configuration | DLD: the analytics section and the environment variable table. |
| An environment variable | DLD: the environment variable table. |
| A dependency added, removed, or upgraded across a major version | HLD: technology choices. DLD: dependencies. |
| A decision | HLD: a new ADR, or the existing ADR updated. Never edit an accepted ADR's decision in place; supersede it with a new one. |
| A change to the change log of either document | Add a row with the date, the version, and the change. |

## The checklist

Before opening a pull request, check the table above against the diff. Then say in the pull request description which document sections changed, or why none needed to.

If a change is in progress and the design is not yet final, the document still gets the decision as it stands, marked as proposed.
