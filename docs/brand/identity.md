# Visual identity and communication style: Miles Still

Status: final for step 3 (D-019 to D-043). Values are in `docs/brand/tokens.json`. The earlier draft (sage, stone, tan, Source Sans 3) is superseded.

## 1. Brand in one paragraph

Miles Still is a steady, practical record of the ordinary miles and how they felt. Coach Been-There, the voice, is calm and unfussy, and reads the whole picture. The look is white and quiet in working screens, and bold where the brand speaks: heavy type, ink, one spark of lilac, and one moment of lime. The product is for working in; the brand is for the moments that matter.

## 2. Two layers of color

**Function layer (fixed, never changed by the brand):**
- **Interactive blue** `#2563EB` (dark `#8AB4FF`). Buttons, links, focus, selected states. Links are underlined.
- **Status:** success `#15803D`, warning `#B45309`, error `#B91C1C`, info teal-blue `#0369A1`. Each has a tint and an icon.

**Brand layer:**
- **Ink** `#12161A`, the brand base. Brand bands, the wordmark, and dark surfaces.
- **Lilac** `#CFC6F5`, the spark on ink. Labels, accents, and taglines on dark surfaces.
- **Violet** `#5B46B8`, lilac's twin for white. Taglines and display type on white. Never on interaction or status, and never underlined.
- **Lime** `#C6F135`, the boom. Used sparingly: at most one per screen, on a milestone, a highlight, or a finished race. Never on interaction or status, and never as body text.
- **Coach's note:** a pale lilac tint `#F2F0FB` panel with an ink rule, labeled "Note from your coach".

Working screens are white. Brand color never fills a working screen.

## 3. Typography

- **Family:** Manrope for everything: display, body, and numbers.
- **Weights:** 800 for display, 700 for headings, 400 and 500 for body.
- **Numbers:** `font-variant-numeric: tabular-nums` on every number (distances, times, zones, scores). Manrope's default digits are proportional, so this is required.
- **Scale:** display 44, h1 40, h2 26, h3 20, body 16, small 14. Line heights 1.05 to 1.5.

## 4. Icons

- **Library:** Phosphor Icons (MIT), installed as `@phosphor-icons/react` (D-054). Use the duotone weight. Import icons one at a time, so the bundle includes only what is used.
- **Style:** a filled, two-tone glyph. The main tone is the full color. The secondary tone is the same color at a fixed 0.2 opacity. Icons are filled shapes, not strokes.
- **One color per context.** Each surface has one main color, and the tint comes from it:
  - On white: violet icons, with a violet tint.
  - On ink: lilac icons, with a lilac tint.
  - Interactive: blue, with a blue tint.
  - Status: the status color, with its tint.
  - Lime: milestone icons on ink only, because a lime tint on white disappears.
- **Sizes:** 16, 20, 24, and 32 px. Icons sit on the text baseline and match the cap height at 24 px.

## 5. Imagery

Images carry as much weight as type.

- **Brand hero:** the dusk ridgeline in ink and lilac, with one yellow sun low on the horizon (D-113, D-114). It stands for the last light before sleep, and the miles still to go.
- **Race Day cover:** the athlete's own photo, natural color, with an ink scrim for the title.
- **Avatars:** round crops, natural color.
- **Empty states:** ridge line art, lilac fill, no lime.
- **Photography:** trail and road at dawn or dusk. Real runners, with consent. No stock images of smiling athletes.

## 5a. Layout

- **Default: Type.** White pages, heavy statements, a violet tagline, one lime highlight, and ink used as a rule. Used for most screens and pages.
- **Brand-heavy pages: Frame.** Ink bands for the homepage, advertising, and Race Day headers.
- **Rejected: Chrome.** An ink header on every screen was too rigid for no real gain.

## 6. Shape, space, motion

- **Spacing:** 4 px base, with steps of 4, 8, 12, 16, 24, 32, 48, 64.
- **Radius:** 4 px by default, at most 6 px.
- **Rules:** 1 px dividers, no shadows.
- **Motion:** 120 ms for small changes, 200 ms for larger ones, ease-out. Disabled under reduced-motion.
- **Breakpoints:** 480, 768, 1024. Athlete screens are designed at phone width first.

## 7. Communication style

The app's own text is short, neutral, sentence case, with no "I" or "we". The coach speaks in first person, in the note panel. Followers appear by name, in their own words. The brand promise ("We keep track. You keep going.") appears only on public pages and invitations, as brand copy.

Microcopy:

| Where | Text |
| --- | --- |
| After saving a run | Logged. |
| After editing | Saved. |
| Hiding a follower comment | Comment hidden. |
| No plan yet | No plan yet. Your coach will set the week. |
| Error | Couldn't save. Try again. |
| Garmin connected | Garmin connected. Last import 09:40. |
| Garmin stopped | Garmin import stopped. Reconnect to resume. You can still log by hand. |
| Invitation page | Sam has invited you to train together. We keep track. You keep going. |
| Race Day footer | Keep track. Keep going. |

Rules:
1. Sentence case. No exclamation marks, no emoji, no hype.
2. The app's own text uses no "I" or "we". The promise is brand copy, used on public pages and invitations.
3. The coach's words are in first person, in the note panel, labeled "Note from your coach".
4. Followers appear by name, in their own words. The app never writes for them.
5. The product says "run" for a run, "session" for strength training, "log", "plan", and "zone".
6. Dates read "Tue 22 Dec". Times read "47:10". Distances use the athlete's unit, kilometers or miles.

## 8. Personality

Coach Been-There: steady, practical, unfussy, experienced, reads the whole picture. See `personality.md`.

## 9. Open items

- Icon set: the final list of icons, chosen when the app is built (D-054).
- The logo (step 4). Includes a white-background version, because the lime dot is invisible on white.
- Trademark, domain, and app-store clearance for "Miles Still" (OQ-24).
- Font license confirmation for Manrope in the hosted build (SIL OFL, so likely fine).
