#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const tone = (hex) => {
  const [r, g, b] = rgb(hex).map((n) => n / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, d };
};
export function cliche(bg, accent) {
  if (!bg || !accent) return '';
  const b = tone(bg), a = tone(accent);
  const beige = b.l > 0.86 && b.d > 0.02 && b.d < 0.17 && b.h >= 24 && b.h <= 72;
  if (beige && a.d > 0.2 && (a.h <= 42 || a.h >= 345)) return `Beige background ${bg} paired with terracotta/brick ${accent} is an overused AI palette; change the background.`;
  if (beige && a.h >= 80 && a.h <= 185 && a.l < 0.45) return `Beige background ${bg} paired with deep green ${accent} is a common AI palette; change the background.`;
  if (b.l < 0.1 && b.d < 0.07 && a.s > 0.65 && a.l > 0.4 && a.h >= 55 && a.h <= 190) return `Near-black background ${bg} paired with neon ${accent} is a common AI palette; shift the background toward a tinted dark hue.`;
  if (a.h >= 235 && a.h <= 275 && a.s > 0.5 && a.l > 0.5 && b.l > 0.9) return `Light gray background paired with indigo-violet ${accent} is a common AI palette.`;
  return '';
}

// ---- OKLCH: adjust lightness while preserving hue ----
const lin = (n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
const gam = (n) => (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);
const oklch = (hex) => {
  const [r, g, b] = rgb(hex).map((n) => lin(n / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, k = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(a, k), h: (Math.atan2(k, a) * 180 / Math.PI + 360) % 360 };
};
const toHex = (L, c, h) => {
  for (; ; c -= 0.004) {
    const a = c * Math.cos(h * Math.PI / 180), k = c * Math.sin(h * Math.PI / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * k) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * k) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * k) ** 3;
    const out = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c <= 0.004 || out.every((n) => n > -0.001 && n < 1.001)) return '#' + out.map((n) => Math.round(gam(Math.min(1, Math.max(0, n))) * 255).toString(16).padStart(2, '0')).join('');
  }
};
// Walk lighter or darker from the base color until the contrast threshold is met.
const shift = (hex, step, against, min) => {
  const { l, c, h } = oklch(hex);
  for (let L = Math.min(0.99, Math.max(0.01, l)); L >= 0.01 && L <= 0.99; L += step) {
    const x = toHex(L, c, h);
    if (contrast(x, against) >= min) return x;
  }
  return step > 0 ? '#ffffff' : '#000000';
};
/** Derive an accent palette from one hex: light-mode button, dark-mode button, dark-mode text/chart color. */
export const accentFrom = (hex) => {
  const light = contrast(hex, '#ffffff') >= 4.5 ? hex : shift(hex, -0.005, '#ffffff', 4.5);
  const page = '#191919';
  const dark = contrast(light, page) >= 2.6 ? light : shift(light, 0.005, page, 2.6);
  const darkOn = contrast(dark, '#ffffff') >= 4.5 ? '#ffffff' : '#191919';
  return { light, dark, 'dark-on': darkOn, line: shift(hex, 0.005, page, 6) };
};

// ---- Traditional colors from zhongguose.com (526 entries, fetched on demand) ----
export const chinese = async () => {
  const res = await fetch('https://zhongguose.com/colors.json', { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`zhongguose.com returned HTTP ${res.status}`);
  return (await res.json()).map(({ name, hex, pinyin }) => ({ name, hex, pinyin, ...oklch(hex) }));
};
export const credit = 'Color values from zhongguose.com. Free for personal non-commercial use with attribution ("Color data from zhongguose.com"); commercial projects require a license: https://zhongguose.com/ai/color-license-hub';
const families = { red: [353, 42], orange: [40, 65], brown: [40, 75], yellow: [75, 105], green: [105, 175], cyan: [175, 235], blue: [235, 275], purple: [275, 353], pink: [325, 48] };
const inHue = (h, [lo, hi]) => (lo <= hi ? h >= lo && h < hi : h >= lo || h < hi);
const use = (c) => {
  if (c.l >= 0.94 && c.c < 0.04) return 'Background / surface';
  if (contrast(c.hex, '#ffffff') >= 4.5) return c.c >= 0.05 ? 'Buttons, headings, and large blocks (white text)' : 'Body text or dark background';
  return contrast(c.hex, '#1c1c1c') >= 7 ? 'Large blocks (dark text)' : 'Illustrations and charts (no text overlay)';
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const key = process.argv[2];
  if (!key) {
    console.log(`Usage: node color.mjs <${Object.keys(families).join('|')}|surface|name-or-pinyin>\nLists traditional colors from zhongguose.com, their hex values, and recommended usage. Pass any name or pinyin to start.mjs via --accent=<value>.`);
    process.exit(0);
  }
  const all = await chinese(), range = families[key];
  const hit = key === 'surface' ? all.filter((c) => use(c) === 'Background / surface')
    : key === 'pink' ? all.filter((c) => c.c >= 0.03 && c.c < 0.18 && c.l >= 0.68 && inHue(c.h, families.pink))
    : key === 'red' ? all.filter((c) => c.c >= 0.05 && (inHue(c.h, families.red) || (c.h >= 42 && c.h < 50 && c.name.includes('\u7ea2'))) && !(c.l >= 0.74 && c.c < 0.14))
    : range ? all.filter((c) => c.c >= 0.04 && inHue(c.h, range) && (key !== 'brown' || c.l < 0.6) && (key !== 'orange' || c.l >= 0.6))
      : all.filter((c) => c.name.includes(key) || c.pinyin.toLowerCase().includes(key.toLowerCase()));
  if (!hit.length) { console.error(`No matching color found: ${key}`); process.exit(1); }
  for (const [place, list] of Object.entries(Object.groupBy(hit, use))) {
    console.log(`\n${place}`);
    for (const c of list.sort((a, b) => b.c - a.c).slice(0, 12)) console.log(`  ${c.hex}  ${c.name} (${c.pinyin})`);
  }
  console.log(`\n${credit}`);
}
