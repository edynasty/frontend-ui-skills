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
  if (beige && a.d > 0.2 && (a.h <= 42 || a.h >= 345)) return `米色底 ${bg} 配陶土或砖红 ${accent}，这是最常见的 AI 配色，换掉底色`;
  if (beige && a.h >= 80 && a.h <= 185 && a.l < 0.45) return `米色底 ${bg} 配深绿 ${accent}，这是常见的 AI 配色，换掉底色`;
  if (b.l < 0.1 && b.d < 0.07 && a.s > 0.65 && a.l > 0.4 && a.h >= 55 && a.h <= 190) return `近黑底 ${bg} 配荧光色 ${accent}，这是常见的 AI 配色，底色换成有明显色相的深色`;
  if (a.h >= 235 && a.h <= 275 && a.s > 0.5 && a.l > 0.5 && b.l > 0.9) return `浅灰底配靛紫 ${accent}，这是常见的 AI 配色`;
  return '';
}

// ---- OKLCH：只改明暗，不改色相 ----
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
// 从原色往亮或往暗走，停在第一个达到对比度的地方
const shift = (hex, step, against, min) => {
  const { l, c, h } = oklch(hex);
  for (let L = Math.min(0.99, Math.max(0.01, l)); L >= 0.01 && L <= 0.99; L += step) {
    const x = toHex(L, c, h);
    if (contrast(x, against) >= min) return x;
  }
  return step > 0 ? '#ffffff' : '#000000';
};
/** 一个颜色变成一套主色：浅色模式的按钮、深色模式的按钮、深色模式里图表和文字用的亮色 */
export const accentFrom = (hex) => {
  const light = contrast(hex, '#ffffff') >= 4.5 ? hex : shift(hex, -0.005, '#ffffff', 4.5);
  const page = '#191919';
  const dark = contrast(light, page) >= 2.6 ? light : shift(light, 0.005, page, 2.6);
  const darkOn = contrast(dark, '#ffffff') >= 4.5 ? '#ffffff' : '#191919';
  return { light, dark, 'dark-on': darkOn, line: shift(hex, 0.005, page, 6) };
};

// ---- 中国色：526 个传统颜色，用的时候现查 ----
export const chinese = async () => {
  const res = await fetch('https://zhongguose.com/colors.json', { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`zhongguose.com 返回 ${res.status}`);
  return (await res.json()).map(({ name, hex, pinyin }) => ({ name, hex, pinyin, ...oklch(hex) }));
};
export const credit = '色值来自中国色 zhongguose.com。个人非商用免费，要在页面上写“数据来自中国色”；公司和商业项目要先买授权：https://zhongguose.com/ai/color-license-hub';
const families = { 红: [353, 42], 橙: [40, 65], 棕: [40, 75], 黄: [75, 105], 绿: [105, 175], 青: [175, 235], 蓝: [235, 275], 紫: [275, 353], 粉: [325, 48] };
const inHue = (h, [lo, hi]) => (lo <= hi ? h >= lo && h < hi : h >= lo || h < hi);
const use = (c) => {
  if (c.l >= 0.94 && c.c < 0.04) return '页面底色';
  if (contrast(c.hex, '#ffffff') >= 4.5) return c.c >= 0.05 ? '按钮、标题、大色块，配白字' : '正文或深色底';
  return contrast(c.hex, '#1c1c1c') >= 7 ? '大色块，配黑字' : '插图、图表，上面不放字';
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const key = process.argv[2];
  if (!key) {
    console.log(`用法: node color.mjs <${Object.keys(families).join('|')}|底色|名字或拼音>\n列出中国传统颜色、色值，和它适合放在哪里。看中的名字直接给 start.mjs：--accent=玉鈫蓝`);
    process.exit(0);
  }
  const all = await chinese(), range = families[key];
  const hit = key === '底色' ? all.filter((c) => use(c) === '页面底色')
    : key === '粉' ? all.filter((c) => c.c >= 0.03 && c.c < 0.18 && c.l >= 0.68 && inHue(c.h, families.粉))
    : key === '红' ? all.filter((c) => c.c >= 0.05 && (inHue(c.h, families.红) || (c.h >= 42 && c.h < 50 && c.name.includes('红'))) && !(c.l >= 0.74 && c.c < 0.14))
    : range ? all.filter((c) => c.c >= 0.04 && inHue(c.h, range) && (key !== '棕' || c.l < 0.6) && (key !== '橙' || c.l >= 0.6))
      : all.filter((c) => c.name.includes(key) || c.pinyin.includes(key.toLowerCase()));
  if (!hit.length) { console.error(`没有找到：${key}`); process.exit(1); }
  for (const [place, list] of Object.entries(Object.groupBy(hit, use))) {
    console.log(`\n${place}`);
    for (const c of list.sort((a, b) => b.c - a.c).slice(0, 12)) console.log(`  ${c.hex}  ${c.name}`);
  }
  console.log(`\n${credit}`);
}
