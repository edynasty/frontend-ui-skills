#!/usr/bin/env node
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accentFrom, chinese, contrast, credit, derivePalette, PALETTES, paletteOptions, rgb, STARTER_PALETTES } from './color.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(root, 'vendor');
const looks = JSON.parse(readFileSync(join(vendor, 'looks.json'), 'utf8'));
const walls = readdirSync(join(vendor, 'wallpapers')).map((f) => f.slice(0, -4));
const palette = JSON.parse(readFileSync(join(vendor, 'colors.json'), 'utf8'));
const args = process.argv.slice(2);
const page = args.find((a) => !a.startsWith('--'));
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const stop = (text) => { console.error(text); process.exit(2); };

const specimens = readdirSync(join(root, 'specimens'), { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(root, 'specimens', d.name)).filter((f) => f.endsWith('.html')).map((f) => `${d.name}/${f.slice(0, -5)}`));

if (!page) {
  console.log(`Usage: node start.mjs <page.html> --from=<starter> [--look=<look>] [--palette=<family>] [--accent=<color>] [--weight=light|balanced|split|dark] [--vibrancy=natural|muted|macaron|vivid] [--harmony=split|analogous|complementary|triadic|monochrome] [--undertow=0.012] [--dark] [--wallpaper=<bg>]

Palettes (compare with color.mjs --palettes --json; --accent and individual controls override a family)
${Object.entries(PALETTES).map(([id, row]) => `  ${id.padEnd(10)} ${row.name} · ${row.fit}`).join('\n')}
Unspecified demo colors: ${Object.entries(STARTER_PALETTES).map(([from, id]) => `${from}=${id}`).join(', ')}. An explicit --look keeps its own colors unless a palette or algorithm option is supplied.

Existing files are never overwritten by default. Pass --force to overwrite a full set of regular files. Specimens strip remote fonts unless --allow-network is passed; --offline also blocks remote zhongguose.com fetches (cached or UI_CHINESE_COLORS_PATH colors still work).

Starters
  admin     Dashboard with overview, order list, split review queue, and settings (sidebar, charts, receipt card, command palette)
  landing   Product showcase landing page with Apple-style editorial rhythm
  glass     Full-bleed photo showcase with floating liquid-glass nav and controls
  phone     Mobile app shell with bottom tabbar, primary action, quick-entry sheet, daily list, and stats
  blank     Minimal blank page wired with the component library and theme
  Specimens ${specimens.join('  ')}

Looks (for admin, phone, and blank)
${Object.entries(looks).map(([k, v]) => `  ${k.padEnd(14)} ${v.note}`).join('\n')}

Accent colors (optional override for the primary color)
  ${Object.keys(palette.accent).join(' ')}
  Or pass a hex value like --accent=#0f6c86, or a color name/pinyin from zhongguose.com (see color.mjs)

Wallpapers (for frosted-glass and liquid-glass, or pass a path to your own image)
  ${walls.join(' ')}`);
  process.exit(0);
}

const from = opt('from');
if (!from) stop('Specify a starter with --from=<name>. Run without arguments to list available starters.');
const warnIgnored = (allowed = []) => {
  const skipped = ['look', 'palette', 'accent', 'weight', 'vibrancy', 'harmony', 'undertow', 'wallpaper'].filter((k) => !allowed.includes(k) && opt(k)).map((k) => `--${k}`);
  if (!allowed.includes('dark') && args.includes('--dark')) skipped.push('--dark');
  if (skipped.length) console.log(`Note: --from=${from} uses its own layout and palette; ignored ${skipped.join(', ')}.`);
};
const file = resolve(page);
const force = args.includes('--force');
const assets = new Map();
const offline = args.includes('--offline');
if (offline && args.includes('--allow-network')) stop('--offline and --allow-network cannot be used together');
// Validate every source and destination before creating even the first asset.
function generate(html) {
  const dirs = new Set([dirname(file)]);
  for (const [dest, src] of assets) {
    if (!statSync(src, { throwIfNoEntry: false })?.isFile()) stop('Missing or invalid asset: ' + src);
    dirs.add(dirname(dest));
  }
  for (const dir of dirs) {
    const info = lstatSync(dir, { throwIfNoEntry: false });
    if (info && !info.isDirectory()) stop('Refusing to write into symlink or non-directory: ' + dir);
  }
  if (dirs.has(file) || assets.has(file)) stop('Page path conflicts with asset path: ' + file);
  for (const target of [file, ...assets.keys()]) {
    const info = lstatSync(target, { throwIfNoEntry: false });
    if (!info) continue;
    if (!info.isFile() || info.nlink > 1) stop('Refusing to overwrite symlink or special file: ' + target);
    if (!force) stop(target + ' already exists. Choose a new directory or pass --force to overwrite the full output set.');
  }
  for (const dir of dirs) mkdirSync(dir, { recursive: true });
  for (const [dest, src] of assets) copyFileSync(src, dest, force ? 0 : constants.COPYFILE_EXCL);
  writeFileSync(file, html, { flag: force ? 'w' : 'wx' });
}

if (from.includes('/')) {
  const name = specimens.find((s) => s === from) ?? specimens.find((s) => s.startsWith(`${from}-`));
  if (!name) stop(`Unknown specimen: ${from}`);
  const html = readFileSync(join(root, 'specimens', `${name}.html`), 'utf8')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">')
    .replace(/<link\b[^>]*\bhref\s*=\s*["'](?:https?:)?\/\/[^>]*>/gi, link => args.includes('--allow-network') ? link : '')
    .replace(/html,\s*body\s*\{[^}]*\}/, (rule) => rule.replace(/(^|[{;])\s*(width|height|overflow):[^;}]*/g, '$1'));
  generate(html);
  console.log(`Generated ${page} from specimen ${name}.
Reference image: ${join(root, 'specimens', `${name}.jpg`)}
${name.startsWith('app/') ? 'This specimen shows phones side by side for marketing visuals. To build a usable app, start from --from=phone and borrow its palette, radii, and artwork.\n' : ''}Specimens are fixed 1200x750 frames. Convert the layout to a responsive hero first: min-height: 100svh, fluid grid/percentage columns, clamp() with vw for display type, and a <760px mobile layout.
Then replace the copy, palette, and focal visual before building lower sections.`);
  warnIgnored();
  process.exit(0);
}

const starter = join(root, 'starters', `${from}.html`);
if (!existsSync(starter)) stop(`Unknown starter: ${from}`);
const wallpaper = (name, dir) => {
  const src = walls.includes(name) ? join(vendor, 'wallpapers', `${name}.jpg`) : resolve(name);
  if (!existsSync(src)) stop(`Unknown wallpaper: ${name}. Available: ${walls.join(' ')}, or pass an image path.`);
  assets.set(join(dir, 'wallpaper.jpg'), src);
};
if (from === 'glass') {
  const ui = join(dirname(file), 'ui'), img = join(dirname(file), 'img');
  for (const f of ['glass.css', 'liquid-glass.js']) assets.set(join(ui, f), join(vendor, f));
  for (const w of ['mist', 'hills', 'dunes']) assets.set(join(img, `${w}.jpg`), join(vendor, 'wallpapers', `${w}.jpg`));
  generate(readFileSync(starter, 'utf8'));
  console.log(`Generated ${page}. Replace the three photos in img/ using photo.mjs, then update copy, pricing, and options. See references/glass.md for glass usage.`);
  warnIgnored();
  process.exit(0);
}
if (from === 'landing') {
  generate(readFileSync(starter, 'utf8'));
  console.log(`Generated ${page}. Use photo.mjs to save two photos as ${join(dirname(page), 'img/hero.jpg')} and img/detail.jpg, then replace copy, specs, and product artwork.`);
  warnIgnored();
  process.exit(0);
}
const explicitLook = opt('look');
const lookName = explicitLook ?? 'minimal';
const look = looks[lookName] ?? stop(`Unknown look: ${explicitLook}. Available: ${Object.keys(looks).join(', ')}`);
const accent = opt('accent');
const options = paletteOptions(opt, stop);
const useAlgo = look.shell !== 'glass' && (!explicitLook || Object.keys(options).length > 0);
if (look.shell === 'glass' && options.palette) console.log(`Note: --look=${lookName} keeps its own colors; ignored --palette.`);
// Starter examples are not brand guidance. A custom seed uses its own chroma
// and harmony unless the caller explicitly pairs it with a family.
if (!explicitLook && !accent && !options.palette && !options.harmony && !options.vibrancy) {
  options.palette = STARTER_PALETTES[from];
}
let accentNote = '', accentHex = '';
if (accent && !palette.accent[accent]) {
  let hex = /^#[0-9a-f]{6}$/i.test(accent) ? accent.toLowerCase() : '';
  if (!hex) {
    const list = await chinese({ file: opt('colors-file'), allowNetwork: !offline }).catch((e) => stop(`Color lookup failed: ${e.message}. Pass a hex value directly, e.g. --accent=#126e82`));
    const q = accent.toLowerCase();
    hex = list.find((c) => c.name === accent || c.pinyin.toLowerCase() === q)?.hex;
    if (hex) accentNote = `\n${credit}`;
  }
  if (!hex) stop(`Unknown color: ${accent}. Pass a hex value like #0f6c86, a color name or pinyin from zhongguose.com, or one of: ${Object.keys(palette.accent).join(' ')}`);
  accentHex = hex;
  if (!useAlgo) palette.accent[accent] = accentFrom(hex);
} else if (accent && palette.accent[accent]) {
  accentHex = palette.accent[accent].light;
}
const lookSeed = explicitLook && !options.palette ? look.light?.primary || palette.accent[look.accent]?.light : undefined;
if (!options.palette && !options.weight && look.mode === 'dark') options.weight = 'dark';
const synthesized = useAlgo ? derivePalette(accentHex || lookSeed, options) : null;
const startsDark = args.includes('--dark') || (synthesized?.meta.weight ?? options.weight) === 'dark';
const initialTokens = synthesized?.tokens[startsDark ? 'dark' : 'light'];
if (accentHex && contrast(accentHex, '#ffffff') < 4.5) {
  const fill = initialTokens?.primary ?? palette.accent[accent][startsDark ? 'dark' : 'light'];
  const ink = initialTokens?.['primary-foreground'] ?? palette.accent[accent][startsDark ? 'dark-on' : 'light-on'] ?? '#ffffff';
  if (ink === '#ffffff' && fill !== accentHex) accentNote = `\nWhite text is hard to read on ${accent} (${accentHex}) (contrast ratio ${contrast(accentHex, '#ffffff').toFixed(1)}:1). Darkened the button fill to ${fill}. You can still use the original color for large blocks or illustrations with dark text.${accentNote}`;
}

// Gray scale steps follow Radix Colors: 2 sidebar bg, 3 subtle surface, 4 selected, 5 hairline border, 7 control border, 11 muted text, 12 body text.
const brand = (name, dark) => { const c = palette.accent[name]; return dark ? { primary: c.dark, 'primary-foreground': c['dark-on'], 'chart-1': c.line } : { primary: c.light, 'primary-foreground': c['light-on'] ?? '#ffffff' }; };
const vars = (mode) => {
  if (synthesized) return synthesized.tokens[mode];
  const dark = mode === 'dark', g = [null, ...palette.gray[look.gray][mode]], page = dark ? g[2] : '#ffffff';
  const v = {
    background: page, foreground: g[12], card: page, popover: dark ? g[3] : '#ffffff', secondary: g[4], muted: g[3], accent: g[3], 'muted-foreground': g[11],
    border: g[5], input: g[7], destructive: dark ? '#ff9592' : '#ce2c31', sidebar: dark ? g[1] : g[2], 'sidebar-accent': g[4], 'sidebar-border': g[5], 'sidebar-muted': g[11],
    'chart-2': '#12a594', 'chart-3': '#e2a336', 'chart-4': '#e54666', 'chart-5': '#6e56cf',
    ...(look.accent && brand(look.accent, dark)), ...look[mode], ...(accent && brand(accent, dark)),
  };
  for (const k of ['card', 'popover', 'secondary', 'accent', 'sidebar', 'sidebar-accent']) v[`${k}-foreground`] ??= v.foreground;
  return { ...v, ring: v.primary, 'sidebar-ring': v.primary, 'sidebar-primary': v.primary, 'sidebar-primary-foreground': v['primary-foreground'], 'chart-1': v['chart-1'] ?? v.primary };
};
const shape = Object.fromEntries(['radius', 'control', 'control-r', 'row'].filter((k) => look[k]).map((k) => [k, look[k]]));
if (look.line || synthesized) Object.assign(shape, { fill: 'var(--field)', 'fill-line': 'var(--input)' });
const effectiveShell = !explicitLook && (synthesized?.meta.weight === 'split' || synthesized?.meta.vibrancy === 'macaron') ? 'flush' : look.shell;
const css = (o) => Object.entries(o).map(([k, v]) => `--${k}: ${v};`).join(' ');
const colors = ['background', 'foreground', 'card', 'popover', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring', 'sidebar', 'sidebar-foreground', 'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-muted', 'sidebar-border', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];

if (synthesized) colors.push(...[1, 2, 3, 4, 5].map(i => `chart-${i}-fill`));
// Use related fills for the large joined strip, never for fine trend lines.
const metricStyles = from === 'admin' && synthesized?.meta.vibrancy === 'macaron' ? `
#metrics { --wash: 35%; } .dark #metrics { --wash: 10%; }
#metrics > div { background: color-mix(in oklab, var(--tint) var(--wash), var(--card)); }
#metrics svg { color: var(--trend); }
${[1, 2, 3, 4].map(i => `#metrics > div:nth-child(${i}) { --tint: var(--chart-${i}-fill); --trend: var(--chart-${i}); }`).join('\n')}
` : '';

const ui = join(dirname(file), 'ui');
assets.set(join(ui, 'style.css'), join(vendor, 'styles', `${look.style}.css`));
for (const f of ['base.css', 'tailwind.js', 'basecoat.js', 'basecoat-chart.js', 'chart.js', 'lucide.js', 'solid.js', 'kit.js']) assets.set(join(ui, f), join(vendor, f));

if (look.shell === 'glass') {
  for (const f of ['glass.css', 'liquid-glass.js']) assets.set(join(ui, f), join(vendor, f));
  wallpaper(opt('wallpaper') ?? look.wallpaper, ui);
}

// Defaults to system fonts. Bundled webfonts apply only to Latin and numerals so CJK punctuation falls back to system CJK fonts.
const files = { Figtree: 'figtree.woff2', 'IBM Plex Sans': 'plex-sans.woff2', 'Geist Mono': 'geist-mono.woff2', 'Source Serif 4': 'source-serif.woff2' };
const extra = [look.font, look.digits, look.heading].filter(Boolean);
for (const f of extra) assets.set(join(ui, files[f]), join(vendor, files[f]));
const faces = extra.map((f) => `@font-face { font-family: "${f}"; src: url(ui/${files[f]}) format("woff2"); font-weight: 200 900; font-display: swap; unicode-range: U+0020-007E, U+00A0-00B6, U+00B8-00FF, U+20AC, U+2212; }\n`).join('');
const system = `-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
const head = `<style>@layer properties, theme, base, components, look, utilities;</style>
<link rel="stylesheet" href="ui/style.css">
<link rel="stylesheet" href="ui/base.css">
<style>
${faces}${metricStyles}:root { ${css({ ...vars('light'), radius: '0.625rem', ...shape })} --font-sans: ${look.font ? `"${look.font}", ` : ''}${system}; }
.dark { ${css(vars('dark'))} color-scheme: dark; }
body { font-family: var(--font-sans); -webkit-font-smoothing: antialiased; }${look.small ? '\n:root { --text-xs: 0.75rem; --text-xs--line-height: 1.125rem; --text-sm: 0.8125rem; --text-sm--line-height: 1.25rem; --text-3xl: 1.625rem; --text-3xl--line-height: 2rem; }' : ''}${look.digits ? `\n:is(td, dd, li span).tabular-nums { font-family: "${look.digits}", var(--font-sans); }` : ''}${look.heading ? `\n:is(h1, h2):not([class*="text-sm"]), .text-3xl, .text-5xl { font-family: "${look.heading}", "Songti SC", "Noto Serif SC", SimSun, serif; }` : ''}
@media (width < 48rem), (pointer: coarse) { :root { --control: 2.75rem; } }
</style>
<script src="ui/tailwind.js"></script>
<style type="text/tailwindcss">
@custom-variant dark (&:where(.dark, .dark *));
@theme inline { ${colors.map((c) => `--color-${c}: var(--${c});`).join(' ')} --radius-sm: max(0px, calc(var(--radius) - 4px)); --radius-md: max(0px, calc(var(--radius) - 2px)); --radius-lg: var(--radius); ${look.radius === '0rem' ? '--radius-xl: 0px; --radius-2xl: 0px;' : '--radius-xl: calc(var(--radius) + 4px); --radius-2xl: calc(var(--radius) + 8px);'} }
@layer base { *, ::before, ::after { border-color: var(--border); } [hidden] { display: none !important; } }
[data-view] { scroll-margin-top: 20rem; }
.chart-box .chart { height: 100%; aspect-ratio: auto; }
.sidebar > nav { border-inline-end: 0 !important; }
@media (width >= 48rem) {
  [data-shell=flush] .frame-pad { padding: 0; } [data-shell=flush] .frame { min-height: 100svh; border: 0; border-inline-start: 1px solid var(--sidebar-border); border-radius: 0; box-shadow: none; }
  [data-shell=float] .frame { box-shadow: 0 1px 2px rgb(0 0 0 / 4%), 0 8px 28px rgb(0 0 0 / 5%); border-color: transparent; } [data-shell=float] .sidebar nav [aria-current=page] { box-shadow: 0 1px 2px rgb(0 0 0 / 6%); }
}
.queue { display: grid; grid-template-columns: 20rem minmax(0, 1fr); height: calc(100svh - 4.5rem - 2px); } [data-shell=flush] .queue { height: calc(100svh - 3.5rem); }
body:has(.queue:not([hidden])) .toaster { bottom: 5rem; }
.queue > :first-child { display: flex; flex-direction: column; min-height: 0; border-inline-end: 1px solid var(--border); } .queue [data-list] { flex: 1; overflow-y: auto; padding: 0.5rem; }
.queue [data-row] { display: grid; gap: 0.25rem; width: 100%; padding: 0.625rem 0.75rem; border-radius: var(--radius-md); font-size: var(--text-sm); line-height: var(--text-sm--line-height); text-align: start; transition: background-color 120ms; } .queue [data-row] b { font-weight: 500; } .queue [data-row] small { font-size: var(--text-xs); line-height: var(--text-xs--line-height); color: var(--muted-foreground); } .queue [data-row]:hover { background: color-mix(in oklab, var(--accent) 60%, transparent); } .queue [data-row][aria-current] { background: var(--accent); } .queue [data-row]:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.queue [data-item] { display: flex; flex-direction: column; min-width: 0; min-height: 0; } .queue-body { flex: 1; overflow-y: auto; padding: 1.5rem; } .queue [data-item] > footer { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1.5rem; border-top: 1px solid var(--border); }
.bill { padding: 1.25rem; border: 1px solid #dcdee2; border-radius: 2px; background: #fff; color: #23262b; font-size: 0.8125rem; box-shadow: 0 1px 2px rgb(0 0 0 / 5%), 0 6px 16px rgb(0 0 0 / 5%); } .bill figcaption { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; padding-bottom: 0.75rem; border-bottom: 2px solid #23262b; } .bill figcaption b { font-size: 1rem; font-weight: 600; } .bill :is(figcaption span, dt) { color: #666b73; } .bill figcaption span { font-size: 0.75rem; font-variant-numeric: tabular-nums; } .bill dl { display: grid; gap: 0.25rem; padding-block: 0.75rem; } .bill dl div { display: flex; gap: 0.75rem; } .bill dt { flex: none; width: 3.25rem; }
.bill table { width: 100%; border-top: 1px solid #dcdee2; } .bill td { padding: 0.5rem 0 0; } .bill td + td { text-align: right; font-variant-numeric: tabular-nums; } .bill tfoot td { padding-top: 0.75rem; font-weight: 600; } .bill > p { display: flex; align-items: center; gap: 0.375rem; margin-top: 1rem; color: #c1201c; } .bill > p svg { width: 1rem; height: 1rem; flex: none; }
@media (width < 48rem) { .queue { display: block; height: auto; } .queue > :first-child { border: 0; } .queue [data-list] { overflow: visible; } .queue [data-item] { display: none; } .queue[data-open] > :first-child { visibility: hidden; } .queue[data-open] [data-item] { display: flex; position: fixed; inset: 0; z-index: 45; background: var(--background); } .queue-body { padding: 0.75rem 1rem 1.5rem; } .queue [data-item] > footer { padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom)); } }
@media (width < 48rem) { [role=menuitem] { min-height: 2.75rem; } .table :is(th, td) { padding-inline: 0.5rem; } .table :is(th, td):first-child { padding-inline-start: 0.875rem; } td label { margin-block: -0.25rem !important; height: 2.5rem !important; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto !important; } *, ::before, ::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; } .tabs > [role="tablist"]::before, .tabbar > div::before, [data-view], dialog, dialog::backdrop, [class*="transition-["] { transition-duration: 0.01ms !important; } }
</style>
<script src="ui/lucide.js" defer></script>
<script src="ui/solid.js" defer></script>
<script src="ui/basecoat.js" defer></script>
<script src="ui/chart.js" defer></script>
<script src="ui/basecoat-chart.js" defer></script>
<script src="ui/kit.js" defer></script>${look.shell === 'glass' ? '\n<link rel="stylesheet" href="ui/glass.css">\n<script src="ui/liquid-glass.js" defer></script>' : ''}`;
let html = readFileSync(starter, 'utf8').replace('{{head}}', () => head);
if (startsDark) html = html.replace('<html lang="en">', '<html lang="en" class="dark">');
html = html.replace('<body', `<body data-shell="${effectiveShell}"`);
if (look.liquid) html = html.replace('<div data-bar>', '<div data-bar data-liquid>').replace('id="add"', 'id="add" data-liquid="tint"').replace('<nav aria-label="Main menu">', '<nav aria-label="Main menu" data-liquid>');
generate(html);
const algoSummary = synthesized
  ? `${options.palette ? `, palette=${options.palette}` : ''}, seed=${synthesized.meta.seed}, weight=${synthesized.meta.weight}, vibrancy=${synthesized.meta.vibrancy}, harmony=${synthesized.meta.harmony}`
  : '';
let swatchLine = '';
if (synthesized && (process.stdout.isTTY || args.includes('--ansi'))) {
  const t = initialTokens;
  const pill = (label, hex) => { const [r, g, b] = rgb(hex); return `\x1b[48;2;${r};${g};${b}m  \x1b[0m ${label}:${hex}`; };
  swatchLine = `\nPalette: ${[pill('sidebar', t.sidebar), pill('bg', t.background), pill('primary', t.primary)].join('  ')}\nFills: ${[1, 2, 3, 4, 5].map(i => pill(i, t[`chart-${i}-fill`])).join('  ')}`;
}
console.log(`Generated ${page} (${from}${explicitLook ? `, ${lookName}` : ''}${accent && accent !== synthesized?.meta.seed ? `, ${accent}` : ''}${algoSummary}) with assets in the adjacent ui/ directory.${swatchLine}
Replace all sample copy, [Sample ...] placeholders, and data with your own, and remove unused sections.${look.shell === 'glass' ? ' The wallpaper is ui/wallpaper.jpg; see references/glass.md for glass usage.' : ''}${accentNote}`);
