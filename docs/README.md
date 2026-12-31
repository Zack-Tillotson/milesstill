# Docs

The design and product documents. The HLD and DLD are the source of truth for design, and the notes in `development/notes/` are build notes, some of them for removed features. When code and a document disagree, one of them is wrong and gets fixed in the same change.

| Path | What it is | Change it when |
| --- | --- | --- |
| `prd.md` | Product requirements (FR, NFR, open questions, decisions). | The product changes. |
| `features.json` | Requirements as data, grouped by feature, with status. | A requirement or its status changes. |
| `high-level-design.md` | The HLD: architecture, containers, packages, routes, authorization, data model, key flows, ADRs (ADR-026 and ADR-027 record the single-owner decision), risks. | A package, route, dependency, or architectural decision changes. |
| `detailed-design.md` | The DLD: how the built parts work (scope, routes, authentication, profile, security rules, validation, configuration, dependencies, tests, functions, domain views), with the change log in section 14. | Any built behavior changes. |
| `development/feature-guide.md` | How to build a feature, the shared-file rules, and the definition of done. | The way the team works changes. |
| `development/views-plan.md` | Every view that builds out the product, its package, route, requirements, and the work packages for parallel build. | A view is added, moved, or finished, or a work package changes. |
| `development/deployment.md` | The steps to put the app live on Firebase and set up its environment. | The deployment steps or the environment change. |
| `development/agent-brief.md` | The common brief for building one domain package end to end, in parallel with others. | The working rules for parallel builds change. |
| `development/notes/` | Build notes by area (for example `api.md`, `rules.md`, `training.md`). Some are for removed features (for example `coaching.md` and `messaging.md`). Read the HLD and DLD for the current design. | Not a design source. Change it only when a note is still in use for the work at hand. |
| `brand/` | Brand story, personality, identity, `logo.md` and `logo/`, `tokens.json`, `brainstorm.md` (the name brainstorm), and `decisions.md` (the brand decision log, to D-127). | A brand decision is made. `scratch/` is git-ignored working material. |
| `garmin/` | The Garmin Personal API contract (`personal-api.openapi.json`) and `README.md` on how the app uses it. | Garmin changes its API, or the endpoints we use change. |
| `app-prompt.md` | The original brief, kept as written. It ends with one dated note on the single-owner direction (D-127). | Only to add a dated direction note. |

Every change to the app that touches design lands with the matching document change, and the change log at the end of each design document records it.
