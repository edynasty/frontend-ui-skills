#!/usr/bin/env node
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accentFrom, chinese, contrast, credit } from './color.mjs';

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
  console.log(`用法: node start.mjs <页面.html> --from=<起始页> [--look=<样子>] [--accent=<颜色>] [--dark] [--wallpaper=<背景>]

默认不会覆盖页面或附属文件。--force 允许覆盖整套普通文件。样张默认移除远程字体，--allow-network 保留；--offline 也禁止中国色查询。

起始页
  admin     后台：概览、列表、逐条处理（审批）、设置四种页面，带侧栏、图表、票面、命令面板
  landing   产品介绍页，苹果官网的排法
  glass     照片铺满的展示页，浮着液态玻璃的导航和控件，适合民宿、旅行、户外、音乐
  phone     手机应用：底部页签、一个主操作、快速记录面板、按天列表、统计
  blank     只带组件库和主题的空页面
  样张       ${specimens.join('  ')}

样子（admin、phone、blank 用）
${Object.entries(looks).map(([k, v]) => `  ${k.padEnd(5, '　')}  ${v.note}`).join('\n')}

颜色（可选，换掉主色）
  ${Object.keys(palette.accent).join(' ')}
  也可以写品牌色，比如 --accent=#0f6c86，或中国传统颜色的名字，比如 --accent=玫瑰紫。名字用 color.mjs 查

背景照片（毛玻璃、液态玻璃用，也可以写自己图片的路径）
  ${walls.join(' ')}`);
  process.exit(0);
}

const from = opt('from');
if (!from) stop('要用 --from= 指定起始页，不带参数运行可以看清单');
const warnIgnored = (allowed = []) => {
  const skipped = ['look', 'accent', 'wallpaper'].filter((k) => !allowed.includes(k) && opt(k)).map((k) => `--${k}`);
  if (!allowed.includes('dark') && args.includes('--dark')) skipped.push('--dark');
  if (skipped.length) console.log(`提示：--from=${from} 自带独立布局与配色，已忽略 ${skipped.join('、')}。`);
};
const file = resolve(page);
const force = args.includes('--force');
const assets = new Map();
const offline = args.includes('--offline');
if (offline && args.includes('--allow-network')) stop('--offline 与 --allow-network 不可同时使用');
// Validate every source and destination before creating even the first asset.
function generate(html) {
  const dirs = new Set([dirname(file)]);
  for (const [dest, src] of assets) {
    if (!statSync(src, { throwIfNoEntry: false })?.isFile()) stop('资源缺失或不是文件：' + src);
    dirs.add(dirname(dest));
  }
  for (const dir of dirs) {
    const info = lstatSync(dir, { throwIfNoEntry: false });
    if (info && !info.isDirectory()) stop('拒绝写入软链或非目录：' + dir);
  }
  if (dirs.has(file) || assets.has(file)) stop('页面名与资源路径冲突：' + file);
  for (const target of [file, ...assets.keys()]) {
    const info = lstatSync(target, { throwIfNoEntry: false });
    if (!info) continue;
    if (!info.isFile() || info.nlink > 1) stop('拒绝覆盖链接或特殊文件：' + target);
    if (!force) stop(target + ' 已存在。换新目录，或确认整套输出均可覆盖后加 --force');
  }
  for (const dir of dirs) mkdirSync(dir, { recursive: true });
  for (const [dest, src] of assets) copyFileSync(src, dest, force ? 0 : constants.COPYFILE_EXCL);
  writeFileSync(file, html, { flag: force ? 'w' : 'wx' });
}

if (from.includes('/')) {
  const name = specimens.find((s) => s === from) ?? specimens.find((s) => s.startsWith(`${from}-`));
  if (!name) stop(`没有样张 ${from}`);
  const html = readFileSync(join(root, 'specimens', `${name}.html`), 'utf8')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">')
    .replace(/<link\b[^>]*\bhref\s*=\s*["'](?:https?:)?\/\/[^>]*>/gi, link => args.includes('--allow-network') ? link : '')
    .replace(/html,\s*body\s*\{[^}]*\}/, (rule) => rule.replace(/(^|[{;])\s*(width|height|overflow):[^;}]*/g, '$1'));
  generate(html);
  console.log(`已生成 ${page}，来自样张 ${name}。
原来的样子：${join(root, 'specimens', `${name}.jpg`)}
${name.startsWith('app/') ? '样张里并排放着几台手机，适合拿来当宣传图。要做能用的应用，从 --from=phone 开始，照这张图换颜色、圆角和图形。\n' : ''}样张是 1200×750 的一屏，坐标都写死了。先把它改成能适应屏幕的首屏：外层 min-height: 100svh，左右位置用栅格和百分比，大字用 clamp() 配 vw，再加 760px 以下的排法。
然后换掉文字、颜色和主角图形，接着写下面的几屏。`);
  warnIgnored();
  process.exit(0);
}

const starter = join(root, 'starters', `${from}.html`);
if (!existsSync(starter)) stop(`没有起始页 ${from}`);
const wallpaper = (name, dir) => {
  const src = walls.includes(name) ? join(vendor, 'wallpapers', `${name}.jpg`) : resolve(name);
  if (!existsSync(src)) stop(`没有这张背景：${name}。可选：${walls.join(' ')}，或写图片的路径`);
  assets.set(join(dir, 'wallpaper.jpg'), src);
};
if (from === 'glass') {
  const ui = join(dirname(file), 'ui'), img = join(dirname(file), 'img');
  for (const f of ['glass.css', 'liquid-glass.js']) assets.set(join(ui, f), join(vendor, f));
  for (const w of ['mist', 'hills', 'dunes']) assets.set(join(img, `${w}.jpg`), join(vendor, 'wallpapers', `${w}.jpg`));
  generate(readFileSync(starter, 'utf8'));
  console.log(`已生成 ${page}。img/ 里的三张照片用 photo.mjs 换成你的题材，再把文字、价格和选项换掉。玻璃的用法见 references/glass.md。`);
  warnIgnored();
  process.exit(0);
}
if (from === 'landing') {
  generate(readFileSync(starter, 'utf8'));
  console.log(`已生成 ${page}。用 photo.mjs 找两张照片存成 ${join(dirname(page), 'img/hero.jpg')} 和 img/detail.jpg，再把文字、规格和产品图换成你的。`);
  warnIgnored();
  process.exit(0);
}
const look = looks[opt('look') ?? '简约'] ?? stop(`没有这种样子：${opt('look')}。可选：${Object.keys(looks).join('、')}`);
const accent = opt('accent');
let accentNote = '';
if (accent && !palette.accent[accent]) {
  let hex = /^#[0-9a-f]{6}$/i.test(accent) ? accent.toLowerCase() : '';
  if (!hex && /[\u4e00-\u9fff]/.test(accent)) {
    if (offline) stop('离线模式不能查询中国色，请使用内置色名或 #rrggbb');
    hex = (await chinese().catch((e) => stop(`查不到中国色：${e.message}。可以直接写色值，比如 --accent=#126e82`))).find((c) => c.name === accent)?.hex;
    accentNote = `\n${credit}`;
  }
  if (!hex) stop(`没有这个颜色：${accent}。可以写 #0f6c86 这样的色值，中国传统颜色的名字，或 ${Object.keys(palette.accent).join(' ')}`);
  const set = palette.accent[accent] = accentFrom(hex);
  if (set.light !== hex) accentNote = `\n${accent}（${hex}）上面放白字看不清，对比度只有 ${contrast(hex, '#ffffff').toFixed(1)}，按钮压深成了 ${set.light}。原色可以用在大色块和插图上，配黑字。${accentNote}`;
}

// 灰阶每一级的用途照 Radix Colors：2 侧栏底，3 浅底，4 选中，5 分隔线，7 控件描边，11 次要文字，12 正文。
const brand = (name, dark) => { const c = palette.accent[name]; return dark ? { primary: c.dark, 'primary-foreground': c['dark-on'], 'chart-1': c.line } : { primary: c.light, 'primary-foreground': '#ffffff' }; };
const vars = (mode) => {
  const dark = mode === 'dark', g = [null, ...palette.gray[look.gray][mode]], page = dark ? g[2] : '#ffffff';
  const v = {
    background: page, foreground: g[12], card: page, popover: dark ? g[3] : '#ffffff', secondary: g[4], muted: g[3], accent: g[3], 'muted-foreground': g[11],
    border: g[5], input: g[7], destructive: dark ? '#ff9592' : '#ce2c31', sidebar: dark ? g[1] : g[2], 'sidebar-accent': g[4], 'sidebar-border': g[5], 'sidebar-muted': g[11],
    'chart-2': '#12a594', 'chart-3': '#e2a336', 'chart-4': '#e54666', 'chart-5': '#6e56cf',
    ...(look.accent && brand(look.accent, dark)), ...look[mode], ...(accent && brand(accent, dark)),
  };
  for (const k of ['card', 'popover', 'secondary', 'accent', 'sidebar', 'sidebar-accent']) v[`${k}-foreground`] = v.foreground;
  return { ...v, ring: v.primary, 'sidebar-ring': v.primary, 'sidebar-primary': v.primary, 'sidebar-primary-foreground': v['primary-foreground'], 'chart-1': v['chart-1'] ?? v.primary };
};
const shape = Object.fromEntries(['radius', 'control', 'control-r', 'row'].filter((k) => look[k]).map((k) => [k, look[k]]));
if (look.line) Object.assign(shape, { fill: 'var(--field)', 'fill-line': 'var(--input)' });
const css = (o) => Object.entries(o).map(([k, v]) => `--${k}: ${v};`).join(' ');
const colors = ['background', 'foreground', 'card', 'popover', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring', 'sidebar', 'sidebar-foreground', 'sidebar-accent', 'sidebar-muted', 'sidebar-border', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];

const ui = join(dirname(file), 'ui');
assets.set(join(ui, 'style.css'), join(vendor, 'styles', `${look.style}.css`));
for (const f of ['base.css', 'tailwind.js', 'basecoat.js', 'basecoat-chart.js', 'chart.js', 'lucide.js', 'solid.js', 'kit.js']) assets.set(join(ui, f), join(vendor, f));

if (look.shell === 'glass') {
  for (const f of ['glass.css', 'liquid-glass.js']) assets.set(join(ui, f), join(vendor, f));
  wallpaper(opt('wallpaper') ?? look.wallpaper, ui);
}

// 默认用系统字体，数字和中文是一套。另配的字体只管英文和数字，中文标点仍归中文字体。
const files = { Figtree: 'figtree.woff2', 'IBM Plex Sans': 'plex-sans.woff2', 'Geist Mono': 'geist-mono.woff2', 'Source Serif 4': 'source-serif.woff2' };
const extra = [look.font, look.digits, look.heading].filter(Boolean);
for (const f of extra) assets.set(join(ui, files[f]), join(vendor, files[f]));
const faces = extra.map((f) => `@font-face { font-family: "${f}"; src: url(ui/${files[f]}) format("woff2"); font-weight: 200 900; font-display: swap; unicode-range: U+0020-007E, U+00A0-00B6, U+00B8-00FF, U+20AC, U+2212; }\n`).join('');
const system = `-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
const head = `<style>@layer properties, theme, base, components, look, utilities;</style>
<link rel="stylesheet" href="ui/style.css">
<link rel="stylesheet" href="ui/base.css">
<style>
${faces}:root { ${css({ ...vars('light'), radius: '0.625rem', ...shape })} --font-sans: ${look.font ? `"${look.font}", ` : ''}${system}; }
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
if (args.includes('--dark') || look.mode === 'dark') html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" class="dark">');
html = html.replace('<body', `<body data-shell="${look.shell}"`);
if (look.liquid) html = html.replace('<div data-bar>', '<div data-bar data-liquid>').replace('id="add"', 'id="add" data-liquid="tint"').replace('<nav aria-label="主菜单">', '<nav aria-label="主菜单" data-liquid>');
generate(html);
console.log(`已生成 ${page}（${from}，${opt('look') ?? '简约'}${accent ? `，${accent}` : ''}），用到的文件在旁边的 ui/ 目录。
里面写着“样例”的内容和数据全部换成你的，不需要的区块整段删掉。${look.shell === 'glass' ? '背景照片是 ui/wallpaper.jpg，玻璃的用法见 references/glass.md。' : ''}${accentNote}`);
