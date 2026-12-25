# Traditional Chinese Colors

Color values come from [zhongguose.com](https://zhongguose.com/ai), totaling 526 traditional Chinese colors. Each color is named after a concrete material or object—such as lotus green, cloisonne blue, or ochre—making it easy to derive palettes from the subject matter.

```bash
node <skill-dir>/scripts/color.mjs blue       # Filter by family, pinyin fragment, or name
node <skill-dir>/scripts/start.mjs index.html --from=admin --look=apple --accent=indigo
node <skill-dir>/scripts/start.mjs index.html --from=admin --look=apple --accent=#0f6c86
```

Results are grouped by safe surface role: page backgrounds; buttons, headings, and large fills with white text; large fills with dark text; and illustrations or charts with no text overlaid. If white text lacks sufficient contrast on the selected accent, `start.mjs` darkens the button shade one step and prints the adjusted color. Dark-mode counterparts are calculated alongside it.

## Pairing Guidelines

- **Back-office and tool views swap only the accent color.** Leave neutrals, dividers, and page backgrounds untouched. Reserve the accent for primary buttons, active states, and the primary chart line.
- **Avoid red accents for back-office tools.** Red already signals errors, rejections, and deletions. If the brand itself is red, use the `minimal` look's black for primary buttons and keep red strictly in the logo.
- **Showcase pages use at most four colors:** one background, one dark ink for text, one primary color, and one accent. Keep accent area under one-fifth of the primary color area.
- **Separate primary and accent hues.** For complementary pairs like blue/orange or green/red, keep one rich and one muted; two saturated hues fight each other.
- **Prefer pure white or very pale tints** (snow white, moon white, white marble). Creamy or dusty off-whites paired with ochre, vermilion, or deep green quickly fall into generic AI-generated palettes.
- **Do not wash an entire page in a single hue from light to dark.** Ramp previews on the reference site demonstrate swatches, not interface layouts.
- **Traditional colors do not imply antique styling.** Clouds, seals, and brush calligraphy belong only when the subject matter calls for them.

## Licensing

Free for personal, non-commercial use with attribution to `zhongguose.com` on the page (for Chinese-language pages, include the exact Chinese attribution text required by the site). Companies and commercial projects must purchase a license from the [License Hub](https://zhongguose.com/ai/color-license-hub) before use. Whenever you use colors from this catalog, notify the user of this licensing requirement at delivery. For commercial projects without a license, use a built-in `--accent=` color name or hex value, or the project's own brand color.
