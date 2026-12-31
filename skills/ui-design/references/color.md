# Seed-Based Palettes & Traditional Chinese Colors

## Choose a family only when colors are open

Start with the product's actual roles, brand assets and explicit preferences. For a new direction, shortlist two plausible treatments and compare the **same** content: can someone find the next action, read small labels, and distinguish selection from warnings? Favor the palette that supports those tasks under the intended lighting. Don't map an industry to a mandatory color, rotate themes randomly, or treat the first sample as a recommendation.

| Family | Useful when | Reconsider when |
|---|---|---|
| `graphite` · 石墨灰 | Images or typography should dominate a restrained, light canvas | Categories need different hues |
| `ocean` · 深海蓝 | A deep navigation rail separates multi-level queues and approvals | A single reading column needs very little chrome |
| `jade` · 松柏绿 | Everyday logs and personal tools benefit from a calm, single-hue hierarchy | Green already denotes success or profit |
| `earth` · 大地色 | Warm surfaces echo food, craft or natural materials | Product photos need a neutral surround for color judgment |
| `morandi` · 莫兰迪 | Muted, varied tints support editorial or home content | Operators need to spot differences at a glance |
| `macaron` · 马卡龙 | Soft, distinct zones group lessons, schedules or collections | Alerts and dense figures should dominate |
| `pop` · 波普色 | A short event or sports interaction benefits from bold contrast | Multiple statuses or sustained reading compete for attention |
| `aurora` · 极光夜 | A dark workspace supports media or low-light use | The main surface is outdoors or printed |

These are recipes, not fixed HEX lists. Open [Palette Lab](../examples/palette-lab.html) offline and choose a family. Enter a brand HEX and select **固定种子色** to recompute all eight previews around that seed. Changing families resets the other controls. Copy a swatch, all five fills, the active theme's CSS, or the command including your overrides.

```bash
node <skill-dir>/scripts/color.mjs --palettes --json                   # Unranked: fit, avoid, settings, colors and contrast
node <skill-dir>/scripts/color.mjs --palettes '#0f6c86' --json        # Hold a brand seed constant
node <skill-dir>/scripts/color.mjs --palette=earth --json             # One full recipe, both themes
node <skill-dir>/scripts/start.mjs index.html --from=phone --palette=jade --accent=#0f6c86 --offline
node <skill-dir>/scripts/color.mjs --derive '#8875d6' --offline       # Custom seed with natural chroma
node <skill-dir>/scripts/color.mjs --derive 靛青 --weight=split --harmony=triadic
node <skill-dir>/scripts/color.mjs --derive '#ffb61e' --weight=balanced # High-cusp yellow keeps golden fill + dark ink text
node <skill-dir>/scripts/color.mjs --scheme 靛青                        # 5-stop tonal ladder: Tint -> Soft -> Vivid -> Deep -> Ink
node <skill-dir>/scripts/color.mjs blue                                 # Search 526 traditional colors (rich primaries first)
node <skill-dir>/scripts/color.mjs dark                                 # Deep dark-stage grounds (>=9.5:1) & luminous highlights
node <skill-dir>/scripts/start.mjs index.html --from=admin --accent=靛青 --weight=split --harmony=triadic --offline
```

`--accent`, `--weight`, `--vibrancy`, `--harmony` and `--undertow` override individual recipe values. The seed is not necessarily the button fill: the contrast solver may change the fill or text. `--accent` alone uses natural chroma without a family in plain starters. Without a color choice the sample pages demonstrate different treatments (`admin`: ocean, `phone`: jade, `blank`: graphite). These fallbacks are for the demo content, not a selection rule. An explicit `--look` keeps its own palette unless a family or algorithm control is supplied. Glass looks and showcase pages retain their own colors.

## Separate area, line and text colors

- `--vibrancy=macaron` lifts large fills into a lighter part of the available gamut. The lightness follows each hue's saturation peak; the chroma is limited by both the seed and the sRGB boundary. Neutral seeds and `--harmony=monochrome` use a tonal sequence instead of inventing unrelated hues.
- Use `--chart-1-fill` through `--chart-5-fill` for broad areas, illustrations and bars. Use the corresponding `--chart-1` through `--chart-5` for strokes or visible edges, not white text over pastel. The Lab's bars show each fill's chroma divided by the maximum at that hue and lightness. Label the data directly.
- `--vibrancy=natural` keeps the seed as the first multicolor fill and softens the other fills. Single-hue and neutral palettes use a tonal sequence instead. `muted` softens colors and varies fill lightness; `vivid` boosts chroma for short, high-emphasis uses. A family chooses a combination of these controls; overriding vibrancy alone does not select a different family.

## Perceptual OKLCH Palette Algorithm (`derivePalette`)

Palettes are synthesized mathematically from any seed color (`#rrggbb` or traditional Chinese color) rather than pulled from fixed preset tables:

1. **Exact sRGB Gamut-Cusp Tracking (`maxChromaAt`, `gamutCusp`).** Every hue peaks in saturation at a different perceptual lightness (e.g., blue `h≈264°` peaks near `L≈0.45`, whereas golden yellow `h≈88°` peaks near `L≈0.85`). The 11-step ramp (`50..950`) scales chroma proportionally to `maxChromaAt(L, h)` so soft seeds (like `葱绿 #9eccab`) preserve their calm relative saturation under `--vibrancy=natural`, while `--vibrancy=vivid` reaches the gamut envelope without sRGB channel clipping or hue drift.
2. **Auto-Polarity Primary Contrast Solver.** When a bright, high-cusp seed (`L_cusp >= 0.77`, `L_seed >= 0.68`, such as `藤黄 #ffb61e`) would lose its golden hue and turn muddy brown if darkened for white text, `derivePalette` and `accentFrom` keep the vivid cusp fill and flip `primary-foreground` to deep hue-matched ink (`>= 7:1`). Mid/low-cusp hues (`靛青`, `鹤顶红`, `荷叶绿`) solve along the gamut curve for crisp `#ffffff` text (`>= 4.6:1`).
3. **Four Structural Weight Modes (`--weight=light|balanced|split|dark`) + Neutral Undertow.** All neutrals (`background`, `card`, `sidebar`, `muted`, `border`, `foreground`, `muted-foreground`) are infused with subtle seed-hue undertow (`--undertow=0.012`) instead of disconnected static gray:
   - `light`: clean tinted paper ground with crisp borders.
   - `balanced`: tinted canvas, more colorful sidebar and selected states, white cards.
   - `split`: deep hue-infused ink sidebar (`L≈0.225`, text contrast `>=12:1`) anchoring a crisp light workspace.
   - `dark`: deep ground, darker rail, elevated cards and lighter chart strokes.
4. **Harmony and status (`--harmony=split|analogous|complementary|triadic|monochrome`).** Recompute the five fill/stroke pairs from perceptual hue angles. Red seeds shift `destructive` toward crimson-rose. Never rely on color alone to distinguish an error.

When searching the optional [Chinese color catalog](https://zhongguose.com/ai), results are grouped by usage:
1. **Rich primaries** (`>=4.5:1` with white text) — buttons, headings, and active blocks.
2. **Deep ink & dark stages** (`>=9:1` with white text) — dark sidebars, hero stages, and dark-mode grounds.
3. **Vivid accents & charts** — high-chroma data series and dark-stage focal highlights.
4. **Light tints & subtle surfaces** (`>=7:1` with dark text) — secondary tags, hover states, and callouts.
5. **Light grounds** — neutral or warm paper canvases.

For a seed that cannot take white text, the algorithm uses either a darker fill or a dark foreground. Always use `--primary` with `--primary-foreground` rather than assuming white.

## Local Cache & Offline Use

Because `zhongguose.com` requires attribution for personal projects and a commercial license for commercial work, the 526-color JSON is **not bundled** inside the MIT-licensed `vendor/` tree. Instead, `color.mjs` and `start.mjs` cache it locally in the user's XDG cache on first fetch:

- **Default cache path:** `${XDG_CACHE_HOME:-~/.cache}/frontend-ui-skills/zhongguose-colors.json` (embeds source URL, bilingual attribution text, license hub link, and timestamp).
- **Offline reuse:** Once cached, `color.mjs --offline` and `start.mjs --offline --accent=靛青` work completely offline with zero network calls and still print the mandatory attribution/license reminder.
- **Refresh or custom License Hub file:** Pass `--refresh` to re-fetch from `zhongguose.com`, or point `UI_CHINESE_COLORS_PATH` / `--colors-file=<path>` at an official License Hub `colors.json` file (both raw `[...]` arrays and `{ colors: [...] }` wrappers are supported).

## Pairing Guidelines

Starting points for a new prototype only. Preserve established brand and semantic roles. Check contrast against the rendered background in every supported theme.

- **Keep lightness range even with soft fills.** Inspect `--scheme` for `Tint → Soft → Vivid → Deep → Ink`. If the composition lacks structure, use deeper text, a distinct active control, or a split sidebar before increasing saturation across the page.
- **Disambiguate brand and status.** If red is the brand, distinguish destructive actions and errors with explicit copy, position and shape, not hue alone.
- **Start with a focused palette:** ground, deep ink, rich primary, and optional secondary accent. Keep secondary emphasis quieter than the main subject; do not remove necessary status or data distinctions to hit a color quota.
- **Separate primary and accent hues.** For complementary pairs like blue/orange or green/red, keep one rich and one muted; two saturated hues at equal area fight each other.
- **Choose a ground for the content.** Compare a crisp neutral ground, a deep dark stage (`obsidian` / `钢青`), or a subject-derived paper tint using real images and body copy.
- **Do not wash an entire page in a single hue gradient from light to dark.** Ramp previews on palette sites demonstrate tonal stops, not full-page background washes.
- **Traditional colors do not imply antique styling.** Clouds, seals, and brush calligraphy belong only when the subject matter calls for them.

## Licensing

Free for personal, non-commercial use with attribution to `zhongguose.com` on the page (for Chinese-language pages, include `"数据来自中国色"` / `"数据来自中国色 (zhongguose.com)"`; for English pages, `"Color data from zhongguose.com"`). Companies and commercial projects must purchase a license from the [License Hub](https://zhongguose.com/ai/color-license-hub) before use. Whenever you use colors from this catalog (including from the local cache), notify the user of this licensing requirement at delivery. For commercial projects without a license, use a built-in `--accent=` color name, a custom hex value, or the project's own brand color.
