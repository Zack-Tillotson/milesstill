# Docs

The design and product documents. These are the source of truth: when code and a document disagree, one of them is wrong and gets fixed in the same change.

| Path | What it is | Change it when |
| --- | --- | --- |
| `prd.md` | Product requirements (FR, NFR, open questions, decisions). | The product changes. |
| `features.json` | Requirements as data, grouped by feature, with status. | A requirement or its status changes. |
| `high-level-design.md` | Architecture: containers, packages, routes, authorization, data model, key flows, ADRs, risks. | A package, route, dependency, or architectural decision changes. |
| `detailed-design.md` | How the built parts work: auth, profile, rules, validation, configuration, tests. | Any built behaviour changes. |
| `development/feature-guide.md` | How to build a feature, the shared-file rules, and the definition of done. | The way the team works changes. |
| `development/views-plan.md` | Every view that builds out the product, its package, route, requirements, and the work packages for parallel build. | A view is added, moved, or finished, or a work package changes. |
| `brand/` | Brand story, personality, identity, logo, tokens (`tokens.json`), and `decisions.md`. | A brand decision is made. `scratch/` is git-ignored working material. |
| `garmin/` | The Garmin Personal API contract and the constraints from Garmin's FAQ. | Garmin changes its API, or the endpoints we use change. |
| `app-prompt.md` | The original brief. Historical; not updated. | Never. |

Every change to the app that touches design lands with the matching document change, and the change log at the end of each design document records it.
