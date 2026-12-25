# 来源和许可

| 内容 | 来自 | 许可 |
|---|---|---|
| `vendor/styles/`、`vendor/basecoat*.js` | [hunvreus/basecoat](https://github.com/hunvreus/basecoat) 1.5.2 | MIT |
| 后台起始页的布局 | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) 的 `dashboard-01` | MIT |
| `vendor/colors.json` 的灰阶和主色 | [Radix Colors](https://www.radix-ui.com/colors) 3.0.0 | MIT |
| `scripts/color.mjs` 查到的传统颜色 | [中国色](https://zhongguose.com)，不打包，用时现查 | 个人非商用免费并署名，商用要买授权 |
| `vendor/base.css` 的字号行高 | [Ant Design](https://ant.design) 6.7.5 的 `genFontMapToken` | MIT |
| `vendor/base.css` 的按钮、按钮组、底部栏 | iOS 26 系统应用截图实测 | 只取尺寸 |
| `vendor/tailwind.js` | [@tailwindcss/browser](https://tailwindcss.com) 4.3.5 | MIT |
| `vendor/chart.js` | [Chart.js](https://www.chartjs.org) 4.6.4 | MIT |
| `vendor/lucide.js` | [Lucide](https://lucide.dev) 1.96.0 | ISC |
| `vendor/solid.js` | [Phosphor Icons](https://phosphoricons.com) 2.1.1 | MIT |
| `vendor/geist-mono.woff2`、`figtree.woff2`、`plex-sans.woff2`、`source-serif.woff2` | [Geist](https://vercel.com/font)、[Figtree](https://github.com/erikdkennedy/figtree)、[IBM Plex](https://github.com/IBM/plex)、[Source Serif 4](https://github.com/adobe-fonts/source-serif) | OFL 1.1 |
| `specimens/`、`references/showcase.md` 的分屏办法 | [alchaincyf/huashu-design](https://github.com/alchaincyf/huashu-design) | MIT |
| `starters/landing.html` 的字号、颜色、版面节奏 | [naplesblue/apple-design-skill](https://github.com/naplesblue/apple-design-skill) | MIT |
| `vendor/liquid-glass.js` 的折射引擎、`references/glass.md` 的光学参数 | [gentpan/liquidglass](https://github.com/gentpan/liquidglass) 1.0.0 | MIT |
| `vendor/wallpapers/` | Wikimedia Commons：Utah Dunes（美国土地管理局）、Palouse（Caleb Riston）、Mackenzie River（Landsat 8）、Desna River（George Chernilevsky） | 公有领域或 CC0 |
| `vendor/photos.json` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark)，照片在 Wikimedia Commons | 目录 MIT，照片各有许可，要署名 |

许可全文在 `vendor/licenses/`。`vendor/kit.js`、`vendor/looks.json`、`vendor/base.css`、`vendor/glass.css` 和 `scripts/` 是自己写的。

`ui/tailwind.js` 在浏览器里现场生成样式，适合原型和内部页面。正式上线的项目按 Tailwind 官方方式构建。
