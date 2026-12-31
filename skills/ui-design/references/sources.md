# Sources and Licenses

| Asset | Source | License |
|---|---|---|
| `vendor/styles/`, `vendor/basecoat*.js` | [hunvreus/basecoat](https://github.com/hunvreus/basecoat) 1.5.2 | MIT |
| Admin starter layout | `dashboard-01` from [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | MIT |
| `vendor/colors.json` neutrals and accents | [Radix Colors](https://www.radix-ui.com/colors) 3.0.0 | MIT |
| Traditional Chinese colors queried by `scripts/color.mjs` | [zhongguose.com](https://zhongguose.com) (not bundled in `vendor/`; fetched on demand and cached in `~/.cache/frontend-ui-skills/zhongguose-colors.json` with attribution metadata) | Free for personal non-commercial use with attribution; commercial use requires a license |
| `vendor/base.css` font size and line-height scale | `genFontMapToken` from [Ant Design](https://ant.design) 6.7.5 | MIT |
| `vendor/base.css` buttons, button groups, and bottom bar | Measured from iOS 26 system app screenshots | Dimensions only |
| `vendor/tailwind.js` | [@tailwindcss/browser](https://tailwindcss.com) 4.3.5 | MIT |
| `vendor/chart.js` | [Chart.js](https://www.chartjs.org) 4.6.4 | MIT |
| `vendor/lucide.js` | [Lucide](https://lucide.dev) 1.96.0 | ISC |
| `vendor/solid.js` | [Phosphor Icons](https://phosphoricons.com) 2.1.1 | MIT |
| `vendor/geist-mono.woff2`, `figtree.woff2`, `plex-sans.woff2`, `source-serif.woff2` | [Geist](https://vercel.com/font), [Figtree](https://github.com/erikdkennedy/figtree), [IBM Plex](https://github.com/IBM/plex), [Source Serif 4](https://github.com/adobe-fonts/source-serif) | OFL 1.1 |
| `specimens/` and section-planning method in `references/showcase.md` | [alchaincyf/huashu-design](https://github.com/alchaincyf/huashu-design) | MIT |
| `starters/landing.html` typography, color, and pacing | [naplesblue/apple-design-skill](https://github.com/naplesblue/apple-design-skill) | MIT |
| `vendor/liquid-glass.js` refraction engine and optical parameters in `references/glass.md` | [gentpan/liquidglass](https://github.com/gentpan/liquidglass) 1.0.0 | MIT |
| `vendor/wallpapers/` | Wikimedia Commons: Utah Dunes (Bureau of Land Management), Palouse (Caleb Riston), Mackenzie River (Landsat 8), Desna River (George Chernilevsky) | Public domain or CC0 |
| `vendor/photos.json` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark); photos hosted on Wikimedia Commons | Catalog MIT; individual photos carry their own licenses requiring attribution |

Full license texts live in `vendor/licenses/`. `vendor/kit.js`, `vendor/looks.json`, `vendor/base.css`, `vendor/glass.css`, and `scripts/` are original to this skill.

`ui/tailwind.js` compiles styles in the browser and fits prototypes and internal pages. Production apps should compile Tailwind through its official build pipeline.

## Design reading

The direction and motion guidance draws on these articles, not on third-party component code or assets. No sign-in, library or hosted service is needed to use it.

- [profpicsou](https://x.com/profpicsou/status/2137540509874770132) — choosing a direction, decomposing references and checking the result in a browser.
- [tutuMochi](https://x.com/tutumochi/status/2137183809544319305) — attention, subtraction, reading comfort and task-specific composition.
- [heyyashd](https://x.com/heyyashd/status/2130575302044827696) — geometry, state swaps and out-of-order demo seeks.
- [VaneAILab](https://x.com/vaneailab/status/2129450720747466978) — physical references, tick hierarchy, damping and moving backdrops.
