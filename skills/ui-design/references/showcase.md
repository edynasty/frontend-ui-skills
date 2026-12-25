# Showcase Pages

## Pick a Specimen

Images and source code for all specimens live under `specimens/`. Open the preview images first and pick by tone—the subject matter does not have to match.

| Tone or subject | Starter / specimen |
|---|---|
| Minimal, Apple-inspired product explanation | `landing` |
| Full-bleed photography with floating glass navigation and controls (stays, travel, outdoors, music) | `glass` — read [glass.md](glass.md) |
| Crisp monochrome tech, AI, or developer tools | `web/19` |
| Generous whitespace, quiet tone for home goods, studios, portfolios | `web/20`, `web/18` (dark, photography) |
| One glyph or symbol as hero (brand launches, small company sites) | `east/11`, `web/06` |
| Newspaper front-page punch (media, research, essays) | `web/01` |
| Bold color-blocked contrast (events, film festivals, rankings) | `web/02`, `web/03` |
| Geometric illustration (education, theater, kids) | `web/10`, `web/05`, `east/09` |
| Rounded, playful consumer apps, learning, sign-ups | `web/04` |
| Audio, music, podcasts | `web/08` |
| Astronomy, science, outdoor field guides | `web/07`, `east/08` |
| Game-inspired, retro | `web/09` |
| Personal site, resume | `web/11` |
| Docs, tutorials, help centers | `web/15` |
| Community, content feeds | `web/17` |
| Long-form essays, oral history, monographs | `east/01`, `east/02` |
| Bookstores, travelogues, stationery | `east/03` |
| Coffee, tea, vintage posters | `east/04` |
| Exhibitions, event posters | `east/05`, `east/10` |
| Night markets, records, street food, neighborhoods | `east/06` |
| Seasonal calendars, cultural tourism, outdoor routes | `east/07` |
| Data-rich features, annual reports, guides | `east/12` |

Mobile apps start from `--from=phone`; use these images for tone: tasks and notes `app/10`, health `app/09` and `app/11`, expense tracking `app/04`, outdoor maps `app/06`, content feeds `app/07`, reading `app/12`, camera and pro tools `app/05`, audio `app/01`, utilities `app/03`, weather and media `app/02`, search and commands `app/08`.

## Using `landing`

- The hero fits cleanly in a single viewport. Use a product photo if available; otherwise draw the product and replace `<img>` with `<svg class="product">`, which displays in full without cropping.
- Match the kettle illustration in `#color`: crisp silhouette, horizontal shading, distinct parts, and a grounded shadow beneath. Keep light, steam, and water effects subtle and secondary.
- The five sections—key numbers, product close-up, interactive demo, specs, and purchase—can be reordered or trimmed, but do not enlarge the type scale.

## Adapting a Specimen

Always replace three things while keeping the skeleton, typographic scale, and tone:

1. **Copy**: replace with real headlines and content. Write a claim or fact unique to this subject—if swapping the brand name still makes the headline work, rewrite it.
2. **Color**: sample from one concrete object in the subject (a streetlamp, enamel plate, kraft shipping box). You know you found it when you can name the object it came from. Use 2–3 chromatic colors plus a neutral ramp. When unsure of exact values, query traditional colors with `color.mjs` (see [color.md](color.md)).
3. **Hero visual**: swap in imagery belonging to the subject.

Lock one type scale up front: one or two display sizes, one subheading, one body size, and one caption size. Draw every subsequent section from that set instead of improvising.

Avoid these cliché palettes: beige background with terracotta or deep green, near-black background with neon glow, and white background with indigo-purple.

## Sections Below the Fold

Specimens only cover the first screen. Before coding, draft a table listing what each section communicates, which layout form it uses, and what the hero visual is. Never repeat the same form in adjacent sections; if you cannot name the visual anchor, the section is not ready yet. Aim for 5 to 7 sections total.

| Form | Good for |
|---|---|
| Product UI or object with 2–3 hairline callouts | What it looks like and what makes it distinctive |
| Interactive mini-demo: slider, toggle, picker | Core usage |
| One oversized number with a brief qualifier | Most persuasive fact |
| Before/after comparison differing in one detail | What changed |
| Full-width map, cross-section, or timeline | Route, process, or schedule of a day |
| Single giant statement filling the viewport | Most important sentence |
| Narrow text column paired with one image | Origin story or the people behind it |
| Hairline-ruled list | Specs, schedule, pricing, FAQ |
| Full-bleed photograph | What being there looks like |
| One action surrounded by open space | Closing: buy, register, contact |

Write times, locations, and prices as crisp lists—do not split them into cards.

## Photography

```bash
node <skill-dir>/scripts/photo.mjs find coffee roasting --shape=wide
node <skill-dir>/scripts/photo.mjs get 497 img/hero.jpg --width=2000
```

The catalog holds 755 curated commercially usable photos spanning landscapes, food, interiors, objects, craft, sports, architecture, cities, and travel. `get` prints focal-point placement and attribution; add the attribution to the footer. Open the downloaded image to verify it actually matches the copy.

- If no photo fits, pick a non-photographic specimen driven by display type, geometry, or data. An unrelated photo is worse than none.
- When no product photo exists, draw a clean, accurate front elevation rather than a messy 3D render. Do not draw people.

## Fonts

Starters strip external font links by default. Start with system fonts; embed licensed local WOFF2 files offline when needed. The font script edits the target HTML, so confirm scope first. Never send internal or sensitive copy or character sets to external font services.

```bash
node <skill-dir>/scripts/font.mjs index.html "Noto Serif SC" 900 --local=title.woff2
# Only when copy is public and approved for Google Fonts, opt in to a networked subset (regenerate if copy changes):
node <skill-dir>/scripts/font.mjs index.html "Noto Serif SC" 900 "Public Title" --allow-network
```

Common CJK/multilingual options include `Noto Sans SC` 900 (heavy), `Noto Serif SC` 900 or 300 (serif), `ZCOOL XiaoWei` 400 (slender serif), `LXGW WenKai TC` 700 (script/kai), and `ZCOOL QingKe HuangYou` 400 (condensed). Use at most two display families per page and system fonts for body text. The `apple` look embeds no custom fonts.

## Mobile

Scale headlines so 5–8 CJK characters (or 2–4 short English words) fit on one line. Recompose the visual rather than scaling down proportionally. Keep the primary action visible above the fold at 44px height or taller.
