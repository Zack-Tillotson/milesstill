# Brand brainstorm: Long Walk (working name)

Status: brainstorm, round 1. Decisions so far are in the next section. Other choices here are still open. The brand must be settled before development (PRD RISK-005, OQ-24). The outcome goes into `packages/core` as Mantine theme tokens, and is checked on the Storybook brand page (NFR-007).

## Decisions so far

- **Name: Miles Still** (decided 2026-12-20). Chosen after the finalists in round 2. Clearance checks are still open.

- **Direction: D, long and quiet.** Calm and minimal. Sage and stone neutrals, thin lines, generous space. Lets the miles speak.
- **Modes: light and dark** from the start. Contrast is checked in both.
- **Name: rename.** "Long Walk" is dropped because of its association with the 1864 Navajo forced march. A replacement name is needed before brand work continues. Options are below.

## What the brand has to carry

From the PRD, these are the facts the brand has to fit:

- **Who uses it.** Distance runners (marathon and ultramarathon), and the coaches who plan their training. Today that's one person in both roles (the owner).
- **Two moods.** Quiet daily logging (under a minute, NFR-001), and a race day, when friends and family follow a runner through a link (FR-011).
- **Candid feedback.** The feeling scale runs from 1 "I'm quitting" to 10 "best day of my life". The product talks honestly about effort, and can be funny about it.
- **Data.** Heart-rate zones, distance, training load. It should look like a tool, and still feel human.
- **Accessibility.** WCAG 2.1 AA (NFR-002). Colour has to hold contrast in light and dark modes.

## The name

"Long Walk" is the working name (OQ-25). Before committing to it, check two things:

1. **Existing associations.** "The Long Walk" is the name of the 1864 forced march of the Navajo (Diné) people to Bosque Redondo. That history is serious, and a running brand should not use the name casually. It is also the title of a novel by Stephen King and a well-known phrase ("long walk to freedom"). Decide whether the association is acceptable before going further.
2. **Availability.** A trademark search, a domain check, and an App Store and Google Play name check. None of these has been done.

If the name changes, the brand directions below still apply. Only the wordmark changes.

## Four directions

Each direction sets a personality, a visual language, and a sample tagline. Colours and type are starting points, not final values. Each one should be checked for WCAG AA contrast before use.

### A. Field notebook (candid and practical)
- **Personality.** A training log kept by someone who has done the miles. Direct, a little dry, honest about hard days.
- **Look.** Off-white paper, ink navy text, one signal colour (a safety orange). Monospace numerals for distances and zones. Thin rules, like a notebook grid. Topographic line as a motif.
- **Type.** A sturdy grotesque for headings, a mono for numbers.
- **Tagline.** "Every mile, on the record."
- **Fit.** Strong for the logging screen. The feeling scale suits it well. Risk: can feel cold on Race Day pages.

### B. Dawn on the road (warm and encouraging)
- **Personality.** A coach who is glad to see you out. Encouraging and human, and funny about the hard parts.
- **Look.** Warm sand and clay neutrals, a dawn gradient used sparingly (sunrise on a single accent). A simple figure on a horizon as the logo.
- **Type.** A friendly serif for headings, a clean sans for body text.
- **Tagline.** "Keep going. We'll keep count."
- **Fit.** Strong for Race Day, where followers are family and friends. Risk: softer, so it may feel less like a training tool.

### C. Split time (fast and bold)
- **Personality.** Performance-first. Short sentences, numbers up front, no fuss.
- **Look.** Near-black background, one electric accent, a condensed display face. Heavy use of big numbers. Dark mode is the default.
- **Type.** A condensed sans for display, a neutral sans for body text.
- **Tagline.** "Miles, earned."
- **Fit.** Strong for progress and adherence views. Risk: intense for someone logging a slow, easy run, and harder to make accessible.

### D. Long and quiet (calm and minimal)
- **Personality.** Unhurried. The app stays out of the way and lets the miles speak.
- **Look.** Sage green and stone neutrals, thin lines, generous space, almost no decoration. Photography, if used, is landscape.
- **Type.** A humanist sans throughout, with a light weight for headings.
- **Tagline.** "One step, then the next."
- **Fit.** Strong for the overall tone and the single-screen logging flow. Risk: can feel passive, and lacks the energy of a race.

## Questions for you

1. **Which personality is closest?** A, B, C, or D, or a mix. The feeling scale suggests candour with humour.
2. **Keep the name?** The Long Walk association (above) needs a decision before brand work goes further.
3. **Dark mode.** Light only for the MVP, or both from the start?
4. **Logo.** Wordmark only, or wordmark plus a symbol?
5. **Race Day audience.** Are followers mostly family and friends (warmer), or a wider public (more neutral)? Race Day is unauthenticated, so this also sets how the page looks to people who have never used the app.

## Next steps once a direction is picked

1. Pick a name and check its availability.
2. Define palette, type, spacing, and radius as tokens in `packages/core`.
3. Build the Storybook "brand demonstration" page: colours with contrast ratios, type scale, buttons, form fields, the feeling scale, heart-rate zone chips, and a Race Day card.
4. Record the decision in the PRD (section 14) and in an ADR in the HLD.

## Name options (round 1)

Each name suits direction D (calm, unhurried, about distance). Availability has not been checked. A trademark search, a domain check, and an app-store name check are needed for any name that is shortlisted.

| Name | Why it fits | Watch for |
| --- | --- | --- |
| **Cairn** | A stone marker left on a trail for the people behind you. Matches the calm tone and the race-day follower idea. | Common name in outdoor and finance brands. |
| **Milepost** | Each run is a marker on a longer route. Plain and descriptive. | Generic word. Likely crowded. |
| **Still Miles** | Calm, and about distance. Reads well in a sentence ("log your still miles"). | Could read as a little sad. |
| **Unhurried** | Direct match for the personality. Says what the product is for. | Could read as a slow-running joke. |
| **Long Stride** | Keeps the stride and distance theme without the old association. | Sounds energetic, which is a little off-direction. |
| **Ledger** | The training log as a record kept over time. Fits the coach side. | Dry. Less about the run itself. |

**Suggested shortlist:** Cairn, Still Miles, Unhurried. These are the three that match D without a problem. The others need a stronger reason.

## Open questions for round 2

1. Pick one or two names from the shortlist, or propose others.
2. Should the name carry the coaching side (a coach-led product), or the runner side?
3. Is a symbol needed (a cairn stack, a single line for a route), or is a wordmark enough?

## Review of the four finalists (round 2)

Domain checks are DNS only, a rough signal. Nothing here is a trademark search.

| Name | .com | Verdict |
| --- | --- | --- |
| **Long Walk** | Registered | Not recommended. The 1864 Navajo forced march is the best-known use of the name. |
| **Long March** | Registered | Not recommended. Strongly tied to Mao's Long March. Martial tone doesn't fit direction D. |
| **Unhurried** | Parked (for sale, likely) | Lead candidate. Closest match to the personality. Risk: can read as slow. Pairs with a coaching philosophy line, such as "Train unhurried." |
| **Still Miles** | Registered | Runner-up. Calm and about distance. Risk: reads as "miles still to go," and "still" can sound stalled. |

Notes:
- The .app and .run domains are mostly free for these names. The .com for Unhurried may be for sale, which is worth pricing.
- A trademark search is still needed for the finalist, in the USPTO database and in the app stores.
