# Logo: Miles Still

Status: final design for step 4 (D-044 to D-050). Trademark and clearance checks are still open (OQ-24), so this is not yet cleared for public use.

## The idea

The wordmark is "miles still" in Manrope Bold. The "i" is the spark: it is always set in the brand colour, the point of light in the name. The app icon is "mi" in a rounded square, so the same spark appears at icon size.

## The assets

| File | Use |
| --- | --- |
| `miles-still-on-white.svg` | Wordmark on white or light surfaces. Violet "i". |
| `miles-still-on-ink.svg` | Wordmark on ink or dark surfaces. Lime "i". |
| `miles-still-mono-ink.svg` | One colour, ink, for print, embossing, and single-colour use. |
| `miles-still-mono-white.svg` | One colour, white, on ink. |
| `icon-mi-ink.svg` | App icon and favicon. Ink square, white "m", lime "i". |
| `icon-mi-white.svg` | Icon on white, with a light border. White square, ink "m", violet "i". |

All wordmarks and icons are outlines built from Manrope Bold, so they render the same without the font installed. The wordmark files include a small margin around the letterforms. Measure clear space from the letters, not from the file edge.

## Colour rules

- **The "i" is always coloured.** In every version, large and small, the whole letter takes the brand colour. There is no separate dot version.
- **Violet** `#5B46B8` on white. **Lime** `#C6F135` on ink.
- **Lime is a logo colour.** It appears in the logo and the app icon. It does not count against the one-boom-per-screen rule for screen content.
- The "m", "les", "still", and the icon's "m" take the ink on white, or white on ink.
- For one-colour use, the "i" takes the same colour as the rest of the word.

## Clear space and minimum size

- **Clear space:** the height of the "i"'s stem, on all sides.
- **Minimum wordmark size:** 16 px from the baseline to the top of the tallest letter, which is about 100 px wide on screen. Below that, use the icon.
- **Minimum icon size:** 16 px.
- **Print:** minimum 10 mm wide for the wordmark. Minimum 8 mm for the icon.

## Don'ts

- Don't set the "i" in the body colour. Its colour is what makes the logo.
- Don't add a dot, outline, shadow, or gradient.
- Don't place the lime wordmark on white, or the violet wordmark on ink.
- Don't stretch, rotate, or retype the wordmark. Use the file.
- Don't use the icon's lime for interaction or status.

## Open items

- Trademark and clearance checks for "Miles Still" and the mark (OQ-24).
- Favicon set: the SVG favicon, the 180 px Apple icon, and the 192, 512 and maskable install icons are generated from `icon-mi-ink.svg` by `scripts/build-app-icons.mjs` (D-115). A 16, 32, 48 px `.ico` for old browsers is not made.
- A social share image, built from the hero illustration and the wordmark.
