#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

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
  if (beige && a.d > 0.2 && (a.h <= 42 || a.h >= 345)) return `Beige background ${bg} paired with terracotta/brick ${accent} is a common AI default; keep only when grounded in the brand or subject.`;
  if (beige && a.h >= 80 && a.h <= 185 && a.l < 0.45) return `Beige background ${bg} paired with deep green ${accent} is a common AI default; keep only when grounded in the brand or subject.`;
  if (b.l < 0.1 && b.d < 0.07 && a.s > 0.65 && a.l > 0.4 && a.h >= 55 && a.h <= 190) return `Near-black background ${bg} paired with neon ${accent} is a common AI default; keep only when grounded in the brand or subject.`;
  if (a.h >= 235 && a.h <= 275 && a.s > 0.5 && a.l > 0.5 && b.l > 0.9) return `Light surface ${bg} paired with indigo-violet ${accent} is a common AI default; keep only when grounded in the brand or subject.`;
  return '';
}

// Shared with the standalone HTML via scripts/sync-palette-lab.mjs.
// <palette-core>
// Recipes set the starting parameters, not fixed swatches. A supplied brand seed
// and individual controls take precedence over the recipe.
export const PALETTES = {
  graphite: {
    name: '石墨灰', fit: '排版、图片与内容优先', avoid: '多类别仅靠色相区分',
    seed: '#465563', weight: 'light', vibrancy: 'muted', harmony: 'monochrome', undertow: 0.003,
  },
  ocean: {
    name: '深海蓝', fit: '多层导航、审批与工作队列', avoid: '单列阅读或轻量表单',
    seed: '#166387', weight: 'split', vibrancy: 'natural', harmony: 'analogous', undertow: 0.011,
  },
  jade: {
    name: '松柏绿', fit: '日常记录、健康与个人工具', avoid: '绿色已专用于成功状态',
    seed: '#20755e', weight: 'balanced', vibrancy: 'natural', harmony: 'monochrome', undertow: 0.016,
  },
  earth: {
    name: '大地色', fit: '餐饮、手作与自然材质', avoid: '需要中性背景的商品校色',
    seed: '#a15d32', weight: 'balanced', vibrancy: 'muted', harmony: 'analogous', undertow: 0.021,
  },
  morandi: {
    name: '莫兰迪', fit: '长文、家居与生活方式', avoid: '依赖强烈色差的实时监控',
    seed: '#956d7c', weight: 'light', vibrancy: 'muted', harmony: 'split', undertow: 0.013,
  },
  macaron: {
    name: '马卡龙', fit: '学习、日程与轻松的分类浏览', avoid: '以告警和密集数字为主的界面',
    seed: '#8875d6', weight: 'balanced', vibrancy: 'macaron', harmony: 'split', undertow: 0.012,
  },
  pop: {
    name: '波普色', fit: '活动、运动与短时强引导', avoid: '长时间阅读和多级状态提示',
    seed: '#e64b31', weight: 'light', vibrancy: 'vivid', harmony: 'triadic', undertow: 0.004,
  },
  aurora: {
    name: '极光夜', fit: '低照度环境、影音与夜间工具', avoid: '户外强光或纸面输出',
    seed: '#39d0bb', weight: 'dark', vibrancy: 'vivid', harmony: 'analogous', undertow: 0.018,
  },
};
export const STARTER_PALETTES = { admin: 'ocean', phone: 'jade', blank: 'graphite' };
export const PALETTE_DEFAULTS = { seed: PALETTES.ocean.seed, weight: 'balanced', vibrancy: 'natural', harmony: 'split', undertow: 0.012 };
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((n) => lin(n / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const lin = (n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
const gam = (n) => (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);
export const oklch = (hex) => {
  const [r, g, b] = rgb(hex).map((n) => lin(n / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const k = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(a, k), h: (Math.atan2(k, a) * 180 / Math.PI + 360) % 360 };
};
const oklchLinear = (L, c, h) => {
  const rad = (h * Math.PI) / 180, a = c * Math.cos(rad), k = c * Math.sin(rad);
  const l = (L + 0.3963377774 * a + 0.2158037573 * k) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * k) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * k) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};
const inGamut = (L, c, h) => {
  if (L <= 0 || L >= 1) return c === 0;
  const [r, g, b] = oklchLinear(L, c, h);
  return r >= -1e-5 && r <= 1 + 1e-5 && g >= -1e-5 && g <= 1 + 1e-5 && b >= -1e-5 && b <= 1 + 1e-5;
};
/** Exact maximum sRGB chroma available at lightness L (0..1) and hue h (0..360). */
export const maxChromaAt = (L, h) => {
  if (L <= 0.001 || L >= 0.999) return 0;
  let lo = 0, hi = 0.37;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    if (inGamut(L, mid, h)) lo = mid; else hi = mid;
  }
  return lo;
};
/** Find the sRGB gamut cusp (L_cusp, C_cusp) where hue h achieves maximum saturation. */
export const gamutCusp = (h) => {
  let bestL = 0.5, bestC = 0;
  for (let L = 0.16; L <= 0.96; L += 0.02) {
    const c = maxChromaAt(L, h);
    if (c > bestC) { bestC = c; bestL = L; }
  }
  for (let step = 0.01; step >= 0.0012; step *= 0.5) {
    for (const dir of [-1, 1]) {
      const L = Math.min(0.99, Math.max(0.01, bestL + dir * step));
      const c = maxChromaAt(L, h);
      if (c > bestC) { bestC = c; bestL = L; }
    }
  }
  return { l: +bestL.toFixed(4), c: +bestC.toFixed(4) };
};
// Callers that already sampled the gamut boundary need not solve it a second time.
const gamutHex = (L, c, h) => '#' + oklchLinear(L, c, h)
  .map((n) => Math.round(gam(Math.min(1, Math.max(0, n))) * 255).toString(16).padStart(2, '0')).join('');
export const toHex = (L, c, h) => {
  const safeL = Math.min(1, Math.max(0, L));
  return gamutHex(safeL, Math.min(Math.max(0, c), maxChromaAt(safeL, h)), h);
};

const needsInkPolarity = (s, cusp, rel) => !(!s || s.c < 0.05) && (
  (s.h >= 58 && s.h <= 118 && s.l >= 0.66 && s.c >= 0.08) ||
  (cusp.l >= 0.77 && s.l >= 0.74 && rel >= 0.72)
);

const VIBRANCY_SCALE = { macaron: 0.78, muted: 0.58, natural: 1, vivid: 1.4 };
const HARMONY_OFFSETS = {
  monochrome: [0, 0, 0, 0, 0],
  analogous: [0, 32, -32, 62, -58],
  complementary: [0, 180, 30, 210, -34],
  split: [0, 150, 210, 55, -55],
  triadic: [0, 120, 240, 60, 180],
};
const RAMP_STEPS = [[50, 0.975], [100, 0.948], [200, 0.88], [300, 0.80], [400, 0.71], [500, 0.61], [600, 0.52], [700, 0.43], [800, 0.34], [900, 0.25], [950, 0.17]];

/**
 * Algorithmic UI palette synthesizer in perceptual OKLCH space.
 * Derives an 11-step gamut-safe ramp, 5-stop tonal ladder, hue-infused neutrals across 4 structural weights
 * (`light`, `balanced`, `split`, `dark`), auto-polarity primary fills, and harmonic 5-series data-viz tokens.
 */
export function derivePalette(seedHex, options = {}) {
  const { palette, catalog = [] } = options;
  if (palette !== undefined && !Object.hasOwn(PALETTES, palette)) throw new RangeError(`Unknown palette: ${palette}`);
  const base = palette === undefined ? PALETTE_DEFAULTS : PALETTES[palette];
  const { weight = base.weight, vibrancy = base.vibrancy, harmony = base.harmony, undertow = base.undertow } = options;
  const macaron = vibrancy === 'macaron';
  const norm = (seedHex ?? base.seed).toLowerCase();
  const seed = oklch(norm);
  const h = seed.h, cusp = gamutCusp(h);
  const localMax = Math.max(0.035, maxChromaAt(seed.l, h));
  const isNeutral = seed.c < 0.015;
  const rel = isNeutral ? seed.c / 0.15 : Math.min(1, seed.c / localMax);
  const vMul = typeof vibrancy === 'number' ? vibrancy : (VIBRANCY_SCALE[vibrancy] ?? 1);
  const effRel = isNeutral
    ? Math.min(0.12, rel * vMul)
    : vibrancy === 'vivid' || vMul > 1.15
      ? Math.min(0.96, Math.max(rel * vMul, 0.76))
      : Math.min(0.95, Math.max(0.24, rel * vMul));

  const curveHex = (L, hue = h, scale = effRel) => gamutHex(L, scale * maxChromaAt(L, hue), hue);
  const solveL = (startL, dir, against, minRatio, hue = h, scale = effRel) => {
    for (let L = Math.min(0.99, Math.max(0.01, startL)); L >= 0.01 && L <= 0.99; L += dir * 0.004) {
      const x = curveHex(L, hue, scale);
      if (contrast(x, against) >= minRatio) return x;
    }
    return dir > 0 ? '#ffffff' : '#000000';
  };

  // Strictly monotonic 11-step perceptual ramp following the hue's true sRGB gamut envelope.
  const ramp = RAMP_STEPS.map(([step, L]) => {
    const taper = L > 0.92 ? 0.55 : L < 0.25 ? 0.72 : 1;
    const hex = curveHex(L, h, effRel * taper);
    return { step, hex, ...oklch(hex), contrastWhite: +contrast(hex, '#ffffff').toFixed(1) };
  });
  const byStep = Object.fromEntries(ramp.map((r) => [r.step, r]));

  // Auto-polarity primary button solver: avoids crushing bright yellows/electric limes into muddy brown.
  const highCuspBright = !isNeutral && needsInkPolarity(seed, cusp, rel);
  const polarity = highCuspBright ? 'ink-on-vivid' : 'white-on-deep';
  const deepInkFg = toHex(0.175, Math.min(0.035, maxChromaAt(0.175, h) * 0.5), h);
  let lightPrimary, lightPrimaryFg, darkPrimary, darkPrimaryFg;
  if (highCuspBright) {
    const keepWarm = macaron || vibrancy === 'natural';
    const targetL = Math.max(0.79, Math.min(0.88, keepWarm ? seed.l : cusp.l));
    lightPrimary = keepWarm && contrast(norm, deepInkFg) >= 7.2 ? norm : curveHex(targetL, h, Math.max(effRel, 0.82));
    if (contrast(lightPrimary, deepInkFg) < 7.2) lightPrimary = solveL(targetL, 1, deepInkFg, 7.2, h, Math.max(effRel, 0.82));
    lightPrimaryFg = deepInkFg;
    darkPrimary = lightPrimary;
    darkPrimaryFg = deepInkFg;
  } else {
    const keepSeed = vibrancy === 'natural' && contrast(norm, '#ffffff') >= 4.55 && contrast(norm, '#ffffff') <= 9.2;
    const actionL = macaron ? Math.min(0.54, Math.max(0.485, seed.l)) : Math.min(0.55, Math.max(0.38, seed.l));
    lightPrimary = keepSeed ? norm : solveL(actionL, -1, '#ffffff', macaron ? 5 : 4.6);
    lightPrimaryFg = '#ffffff';
    darkPrimary = solveL(macaron ? 0.565 : Math.max(oklch(lightPrimary).l, 0.50), -1, '#ffffff', 4.58);
    darkPrimaryFg = '#ffffff';
  }

  // Neutral surface generator infused with subtle seed-hue undertow.
  const u = isNeutral ? 0 : Math.max(0, Math.min(0.035, undertow));
  const neutralAt = (L, scale = 1) => gamutHex(L, Math.min(u * scale, maxChromaAt(L, h) * (macaron ? 0.68 : 0.28)), h);
  const solveNeutral = (startL, dir, against, minRatio, scale = 1.1) => {
    for (let L = startL; L >= 0.02 && L <= 0.98; L += dir * 0.005) {
      const x = neutralAt(L, scale);
      if (contrast(x, against) >= minRatio) return x;
    }
    return dir > 0 ? '#ffffff' : '#000000';
  };

  // Collision-safe destructive red (shifts toward deep crimson-rose when brand seed is already red/vermilion).
  const redDist = Math.min(Math.abs(h - 24), 360 - Math.abs(h - 24));
  const destHue = redDist < 28 ? 350 : 25;
  const destLight = solveL(0.485, -1, '#ffffff', 5.1, destHue, macaron ? 0.72 : 0.86);
  // Destructive is foreground ink (including on the starter's tinted destructive buttons).
  const destDark = curveHex(0.795, destHue, 0.8);

  // Related large fills and fine marks share a hue, not a lightness. A pastel line
  // on a white card is illegible; a line color covering the card overwhelms it.
  const tonal = isNeutral || harmony === 'monochrome';
  const offsets = HARMONY_OFFSETS[harmony] ?? HARMONY_OFFSETS.split;
  const fillAt = (hue, peak, i) => {
    if (macaron) {
      // Higher-cusp hues need more light; soften the approach to the gamut boundary.
      const L = tonal ? 0.72 + 0.055 * i : 0.83 + (peak.l - 0.5) * 0.15 + (i === 0 ? -0.02 : 0);
      const target = 0.053 + 0.052 * rel;
      return gamutHex(L, isNeutral ? 0 : target * Math.tanh(maxChromaAt(L, hue) / target), hue);
    }
    // A single hue needs a wider value range. Dusty multicolor fills also vary
    // in lightness, so adjacent samples don't merge at low chroma.
    if (tonal) {
      const taper = vibrancy === 'natural' ? 1 - i * 0.1 : 1;
      return curveHex(0.34 + 0.14 * i, hue, effRel * taper);
    }
    if (vibrancy === 'muted') {
      const L = 0.55 + 0.075 * i;
      return gamutHex(L, Math.min(0.082, maxChromaAt(L, hue) * effRel), hue);
    }
    // Match the brand in the first area. A similar fraction of the gamut can
    // be much more intense in a different hue, so cap its absolute chroma too.
    if (vibrancy === 'natural') {
      if (!i) return norm;
      const L = 0.5 + 0.085 * i + 0.16 * (peak.l - 0.7);
      const C = Math.min(seed.c, 0.14) * (1 - 0.09 * i);
      return gamutHex(L, Math.min(C, effRel * maxChromaAt(L, hue)), hue);
    }
    return curveHex(Math.min(0.86, Math.max(0.6, peak.l)), hue);
  };
  const series = offsets.map((deg, i) => {
    const hue = tonal ? h : (h + deg + 360) % 360;
    const peak = i === 0 || tonal ? cusp : gamutCusp(hue);
    return { hue, peak, fill: fillAt(hue, peak, i) };
  });
  const makeCharts = (onBg, dark) => {
    const tokens = {};
    series.forEach(({ hue, peak, fill }, i) => {
      const key = `chart-${i + 1}`;
      const L = tonal ? (dark ? 0.62 : 0.36) + 0.075 * i
        : dark ? Math.min(0.82, Math.max(0.69, peak.l * 0.96)) : Math.min(0.65, Math.max(0.5, peak.l * 0.86));
      const scale = tonal ? effRel : macaron ? Math.max(0.45, effRel * 0.92) : Math.max(effRel, 0.62) * (i === 1 ? 0.8 : 0.72);
      if (!i && !tonal && !highCuspBright && !dark) tokens[key] = lightPrimary;
      else if (!i && highCuspBright && dark) tokens[key] = darkPrimary;
      else tokens[key] = solveL(L, dark ? 1 : -1, onBg, dark ? 4.2 : macaron ? 3.65 : 3.1, hue, scale);
      tokens[`${key}-fill`] = fill;
    });
    return tokens;
  };

  const buildMode = (modeWeight) => {
    if (modeWeight === 'dark') {
      const bg = neutralAt(macaron ? 0.19 : 0.16, 1.35), card = neutralAt(macaron ? 0.235 : 0.205, 1.45);
      const sidebar = neutralAt(macaron ? 0.16 : 0.125, 1.4);
      const fg = neutralAt(0.95, 0.45), mutedFg = solveNeutral(0.735, 1, card, 5.2, 1.0);
      const sideMuted = solveNeutral(0.72, 1, sidebar, 5.0, 1.0);
      const charts = makeCharts(card, true);
      const base = {
        ...charts, background: bg, foreground: fg, card, popover: neutralAt(macaron ? 0.26 : 0.235, 1.45),
        primary: darkPrimary, 'primary-foreground': darkPrimaryFg,
        secondary: neutralAt(macaron ? 0.31 : 0.245, 1.4), muted: neutralAt(macaron ? 0.27 : 0.225, 1.35),
        accent: curveHex(macaron ? 0.32 : 0.265, h, isNeutral ? 0 : 0.42),
        'muted-foreground': mutedFg, border: neutralAt(macaron ? 0.34 : 0.295, 1.35), input: neutralAt(0.395, 1.35),
        destructive: destDark, ring: charts['chart-1'],
        sidebar, 'sidebar-foreground': neutralAt(0.945, 0.45),
        'sidebar-accent': macaron ? curveHex(0.33, h, effRel * 0.85) : neutralAt(0.22, 1.5), 'sidebar-accent-foreground': '#ffffff',
        'sidebar-border': neutralAt(0.265, 1.35), 'sidebar-muted': sideMuted,
        'sidebar-ring': charts['chart-1'], 'sidebar-primary': darkPrimary, 'sidebar-primary-foreground': darkPrimaryFg,
      };
      for (const k of ['card', 'popover', 'secondary', 'accent']) base[`${k}-foreground`] = fg;
      return base;
    }
    const isBalanced = modeWeight === 'balanced', isSplit = modeWeight === 'split';
    const bg = isBalanced ? neutralAt(macaron ? 0.974 : 0.962, 0.95) : isSplit ? neutralAt(0.978, 0.65) : neutralAt(0.993, 0.35);
    const card = '#ffffff', fg = neutralAt(macaron ? 0.255 : 0.19, macaron ? 2.4 : 1.5);
    const mutedFg = solveNeutral(macaron ? 0.455 : 0.47, -1, bg, 4.9, 1.1);
    const sidebar = isSplit
      ? curveHex(0.225, h, isNeutral ? 0 : 0.45)
      : neutralAt(isBalanced ? 0.932 : 0.968, macaron ? 2.45 : isBalanced ? 1.25 : 0.75);
    const sideFg = isSplit ? neutralAt(0.955, 0.45) : fg;
    const sideAccent = isSplit
      ? toHex(0.295, isNeutral ? 0 : Math.min(0.055, maxChromaAt(0.295, h) * 0.48), h)
      : macaron ? curveHex(isBalanced ? 0.865 : 0.905, h, effRel) : isBalanced ? '#ffffff' : neutralAt(0.932, 1.0);
    const sideAccentFg = isSplit ? '#ffffff' : fg;
    const sideBorder = isSplit
      ? toHex(0.305, isNeutral ? 0 : Math.min(0.048, maxChromaAt(0.305, h) * 0.42), h)
      : neutralAt(macaron ? 0.885 : isBalanced ? 0.855 : 0.90, 1.05);
    const sideMuted = isSplit ? solveNeutral(0.72, 1, sidebar, 5.2, 0.9) : solveNeutral(0.45, -1, sideAccent, 4.6);
    const charts = makeCharts(bg, false);
    const base = {
      ...charts, background: bg, foreground: fg, card, popover: '#ffffff',
      primary: lightPrimary, 'primary-foreground': lightPrimaryFg,
      secondary: neutralAt(isBalanced ? 0.925 : 0.935, macaron ? 1.85 : 1.1),
      muted: neutralAt(isBalanced ? 0.94 : 0.952, 1.0),
      accent: curveHex(isBalanced ? 0.925 : 0.942, h, isNeutral ? 0 : macaron ? 0.78 : 0.45),
      'muted-foreground': mutedFg,
      border: neutralAt(macaron ? 0.904 : isBalanced ? 0.85 : isSplit ? 0.865 : 0.895, 1.1),
      input: neutralAt(isBalanced ? 0.78 : 0.825, 1.15),
      destructive: destLight, ring: charts['chart-1'],
      sidebar, 'sidebar-foreground': sideFg,
      'sidebar-accent': sideAccent, 'sidebar-accent-foreground': sideAccentFg,
      'sidebar-border': sideBorder, 'sidebar-muted': sideMuted,
      'sidebar-ring': isSplit ? sideFg : charts['chart-1'], 'sidebar-primary': lightPrimary, 'sidebar-primary-foreground': lightPrimaryFg,
    };
    for (const k of ['card', 'popover', 'secondary', 'accent']) base[`${k}-foreground`] = fg;
    return base;
  };

  const lightTokens = buildMode(weight === 'dark' ? 'balanced' : weight);
  const darkTokens = buildMode('dark');
  const active = weight === 'dark' ? darkTokens : lightTokens;

  const nearest = (hex) => {
    if (!catalog.length) return null;
    const t = oklch(hex);
    let best = null, bestDist = Infinity;
    for (const item of catalog) {
      const dh = Math.min(Math.abs(t.h - item.h), 360 - Math.abs(t.h - item.h)) / 180;
      const d = Math.hypot((t.l - item.l) * 1.7, (t.c - item.c) * 1.5, dh * Math.min(t.c, item.c) * 2.4);
      if (d < bestDist) { bestDist = d; best = item; }
    }
    return bestDist <= 0.14 ? best : null;
  };

  let tintHex = byStep[100].hex;
  if (contrast(tintHex, '#16202a') < 11) tintHex = solveL(0.95, 1, '#16202a', 11, h, effRel * 0.45);
  let softHex = byStep[200].hex;
  if (contrast(softHex, '#16202a') < 7) softHex = solveL(0.84, 1, '#16202a', 7, h, effRel * 0.7);
  const deepStopHex = highCuspBright ? solveL(0.49, -1, '#ffffff', 4.6) : lightPrimary;
  let vividStopHex = (highCuspBright ? byStep[300] : byStep[500]).hex;
  if (vividStopHex === deepStopHex) vividStopHex = curveHex(Math.min(0.72, oklch(deepStopHex).l + 0.12), h, Math.max(effRel, 0.7));
  let inkStopHex = byStep[900].hex;
  if (contrast(inkStopHex, '#ffffff') < 10.5) inkStopHex = solveL(0.24, -1, '#ffffff', 10.5, h, effRel * 0.65);

  const stops = [
    { role: 'Tint', zh: '淡底', hex: tintHex, usage: 'Tag/callout surface (dark text)' },
    { role: 'Soft', zh: '柔辅', hex: softHex, usage: 'Selected fill or dark-mode chart line' },
    { role: 'Vivid', zh: '鲜明', hex: vividStopHex, usage: 'Focal highlight, chart primary, dark-stage accent' },
    { role: 'Deep', zh: '沉稳', hex: deepStopHex, usage: 'Primary button & active control (white text >=4.5:1)' },
    { role: 'Ink', zh: '浓墨', hex: inkStopHex, usage: 'Dark sidebar, hero stage, or headline ink (>=10.5:1)' },
  ].map((s) => ({ ...s, contrastWhite: +contrast(s.hex, '#ffffff').toFixed(1), near: nearest(s.hex) }));

  return {
    meta: {
      palette, seed: norm, weight, vibrancy, harmony, undertow: u, polarity, effRel: +effRel.toFixed(3),
      seedOklch: { l: +seed.l.toFixed(4), c: +seed.c.toFixed(4), h: +seed.h.toFixed(2) },
      cusp,
      primaryOklch: oklch(active.primary),
      vividOklch: oklch(vividStopHex),
      contrast: {
        primaryOnFg: +contrast(active.primary, active['primary-foreground']).toFixed(2),
        textOnBg: +contrast(active.foreground, active.background).toFixed(2),
        mutedOnBg: +contrast(active['muted-foreground'], active.background).toFixed(2),
        sidebarText: +contrast(active['sidebar-foreground'], active.sidebar).toFixed(2),
      },
    },
    ramp,
    stops,
    tokens: { light: lightTokens, dark: darkTokens, active },
  };
}

// The same unranked comparison powers the offline picker and the agent CLI.
export function comparePalettes(seedHex, options = {}) {
  return Object.entries(PALETTES).map(([id, { name, fit, avoid }]) => {
    const { meta, tokens: { active } } = derivePalette(seedHex, { ...options, palette: id });
    const { seed, weight, vibrancy, harmony, undertow, contrast } = meta;
    const fills = [1, 2, 3, 4, 5].map(i => active[`chart-${i}-fill`]);
    return { id, name, fit, avoid, seed, weight, vibrancy, harmony, undertow, fills,
      background: active.background, sidebar: active.sidebar, primary: active.primary, contrast };
  });
}
// </palette-core>

export function paletteOptions(opt, stop) {
  const choices = {
    palette: Object.keys(PALETTES), weight: ['light', 'balanced', 'split', 'dark'],
    vibrancy: Object.keys(VIBRANCY_SCALE), harmony: Object.keys(HARMONY_OFFSETS),
  };
  const options = {};
  for (const [key, allowed] of Object.entries(choices)) {
    const value = opt(key);
    if (value === undefined) continue;
    if (!allowed.includes(value)) stop(`Unknown --${key}=${value}. Use ${allowed.join(', ')}.`);
    options[key] = value;
  }
  const tint = opt('undertow');
  if (tint !== undefined) {
    if (!tint.trim() || !Number.isFinite(Number(tint))) stop('--undertow must be a number.');
    options.undertow = Number(tint);
  }
  return options;
}

const shift = (hex, step, against, min) => {
  const { l, c, h } = oklch(hex);
  const rel = c / Math.max(0.03, maxChromaAt(l, h));
  for (let L = Math.min(0.99, Math.max(0.01, l)); L >= 0.01 && L <= 0.99; L += step) {
    const x = gamutHex(L, Math.min(c, Math.max(rel, 0.5) * maxChromaAt(L, h)), h);
    if (contrast(x, against) >= min) return x;
  }
  return step > 0 ? '#ffffff' : '#000000';
};

/** Derive an accent palette from one hex, preserving vivid yellows/electric limes via dark-ink auto-polarity. */
export const accentFrom = (hex) => {
  const s = oklch(hex), cusp = gamutCusp(s.h), page = '#191919';
  const rel = s.c / Math.max(0.035, maxChromaAt(s.l, s.h));
  if (needsInkPolarity(s, cusp, rel)) {
    const ink = toHex(0.18, Math.min(0.035, maxChromaAt(0.18, s.h) * 0.5), s.h);
    const fill = contrast(hex, ink) >= 7 ? hex.toLowerCase() : shift(hex, 0.005, ink, 7);
    return { light: fill, 'light-on': ink, dark: fill, 'dark-on': ink, line: contrast(fill, page) >= 6 ? fill : shift(fill, 0.005, page, 6) };
  }
  const light = contrast(hex, '#ffffff') >= 4.5 ? hex.toLowerCase() : shift(hex, -0.005, '#ffffff', 4.55);
  const dark = contrast(light, page) >= 2.6 ? light : shift(light, 0.005, page, 2.6);
  const darkOn = contrast(dark, '#ffffff') >= 4.5 ? '#ffffff' : page;
  return { light, 'light-on': '#ffffff', dark, 'dark-on': darkOn, line: shift(hex, 0.005, page, 6) };
};

/** Build a 5-stop full-depth tonal ladder using the OKLCH gamut-cusp engine. */
export const schemeFrom = (seedHex, catalog = [], options = {}) => derivePalette(seedHex, { ...options, catalog }).stops;

// ---- Traditional colors from zhongguose.com (526 entries, cached locally with attribution metadata) ----
const SOURCE_URL = 'https://zhongguose.com/colors.json';
const LICENSE_URL = 'https://zhongguose.com/ai/color-license-hub';
export const credit = `Color values from zhongguose.com (数据来自中国色 zhongguose.com). Free for personal non-commercial use with page attribution ("数据来自中国色" / "Color data from zhongguose.com"); commercial projects require a license: ${LICENSE_URL}`;
export const cacheFile = () => join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'frontend-ui-skills', 'zhongguose-colors.json');

const hydrate = (raw) => {
  const list = Array.isArray(raw) ? raw : raw?.colors;
  if (!Array.isArray(list) || !list.length) throw new Error('Invalid traditional color catalog JSON');
  return list.map(({ name, hex, pinyin, RGB, CMYK }) => {
    const norm = String(hex).toLowerCase();
    return { name, hex: norm, pinyin, ...(RGB && { RGB }), ...(CMYK && { CMYK }), ...oklch(norm) };
  });
};

export const chinese = async ({ file, refresh = false, allowNetwork = true } = {}) => {
  const explicit = file || process.env.UI_CHINESE_COLORS_PATH;
  if (explicit) {
    const resolved = resolve(explicit);
    if (!existsSync(resolved)) throw new Error(`Color file not found: ${resolved}`);
    return Object.assign(hydrate(JSON.parse(readFileSync(resolved, 'utf8'))), { sourcePath: resolved, fromCache: true });
  }
  const target = cacheFile();
  if (!refresh && existsSync(target)) {
    try {
      return Object.assign(hydrate(JSON.parse(readFileSync(target, 'utf8'))), { sourcePath: target, fromCache: true });
    } catch {}
  }
  if (!allowNetwork) {
    throw new Error(`No local traditional color cache at ${target}. Run "node color.mjs blue" online once or set UI_CHINESE_COLORS_PATH`);
  }
  const res = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`zhongguose.com returned HTTP ${res.status}`);
  const payload = await res.json();
  const rawList = Array.isArray(payload) ? payload : payload?.colors;
  const entries = hydrate(rawList);
  try {
    mkdirSync(dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.tmp`;
    const clean = rawList.map(({ name, hex, pinyin, RGB, CMYK }) => ({
      name, hex: String(hex).toLowerCase(), pinyin, ...(RGB && { RGB }), ...(CMYK && { CMYK }),
    }));
    writeFileSync(tmp, JSON.stringify({
      source: SOURCE_URL,
      attribution: { zh: '数据来自中国色 (zhongguose.com)', en: 'Color data from zhongguose.com' },
      license: `个人非商用免费（需在页面标注“数据来自中国色”或“Color data from zhongguose.com”）；商业项目须购买授权：${LICENSE_URL}`,
      licenseEn: credit,
      licenseUrl: LICENSE_URL,
      cachedAt: new Date().toISOString(),
      count: clean.length,
      colors: clean,
    }, null, 2) + '\n');
    renameSync(tmp, target);
  } catch {}
  return Object.assign(entries, { sourcePath: target, fromCache: false });
};

const families = { red: [353, 42], orange: [40, 65], brown: [40, 75], yellow: [75, 105], green: [105, 175], cyan: [175, 235], blue: [235, 275], purple: [275, 353], pink: [325, 48] };
const inHue = (h, [lo, hi]) => (lo <= hi ? h >= lo && h < hi : h >= lo || h < hi);
const ROLES = [
  'Rich primaries — buttons, headings & active blocks (white text >=4.5:1)',
  'Deep ink & dark stages — dark backgrounds, sidebars & body ink (white text >=9:1)',
  'Vivid accents & charts — data series & dark-stage highlights (no white body text)',
  'Light tints & subtle surfaces — secondary fills (dark text >=7:1)',
  'Light grounds — page & card backgrounds (dark text)',
];
const use = (c) => {
  if (c.l >= 0.93 && c.c < 0.045) return ROLES[4];
  const cw = contrast(c.hex, '#ffffff');
  if (cw >= 4.5) return c.c >= 0.06 && c.l >= 0.31 && cw < 10 ? ROLES[0] : ROLES[1];
  return c.c >= 0.11 || contrast(c.hex, '#1c1c1c') < 7 ? ROLES[2] : ROLES[3];
};

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rawArgs = process.argv.slice(2);
  const opt = (name, fallback) => rawArgs.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
  const stop = (message) => { console.error(message); process.exit(2); };
  const options = paletteOptions(opt, stop);
  const schemeMode = rawArgs.includes('--scheme');
  const deriveMode = rawArgs.includes('--derive') || (options.palette && !schemeMode);
  const asJson = rawArgs.includes('--json');
  const useAnsi = !asJson && !rawArgs.includes('--no-ansi') && Boolean(process.stdout.isTTY || rawArgs.includes('--ansi'));
  const chip = (hex) => {
    if (!useAnsi || !/^#[0-9a-f]{6}$/i.test(hex)) return '';
    const [r, g, b] = rgb(hex);
    return `\x1b[48;2;${r};${g};${b}m   \x1b[0m `;
  };
  const refresh = rawArgs.includes('--refresh');
  const offline = rawArgs.includes('--offline');
  const input = rawArgs.find((a) => !a.startsWith('--'));
  const key = input ?? PALETTES[options.palette]?.seed;
  const isHex = /^#[0-9a-f]{6}$/i.test(key);
  if (rawArgs.includes('--palettes')) {
    if (deriveMode || schemeMode || (input !== undefined && !isHex)) stop('Use --palettes with an optional #rrggbb seed, not a single palette or catalog query.');
    const rows = comparePalettes(input, options);
    if (asJson) console.log(JSON.stringify(rows, null, 2));
    else for (const row of rows) {
      console.log(`${row.id.padEnd(10)} ${row.name} · ${row.fit}（慎用：${row.avoid}）`);
      console.log(`  ${row.fills.map(hex => chip(hex) + hex).join('  ')}  ${row.weight}  primary=${row.primary} (${row.contrast.primaryOnFg}:1)`);
    }
    process.exit(0);
  }
  if (!key) {
    console.log(`Usage: node color.mjs --palettes ['#rrggbb'] [--json]     Compare all families offline, optionally on one brand seed.
       node color.mjs --palette=<${Object.keys(PALETTES).join('|')}> ['#rrggbb'] [--json]
       node color.mjs <${Object.keys(families).join('|')}|dark|surface|name-or-pinyin|#rrggbb> [--derive] [--scheme] [--weight=light|balanced|split|dark] [--vibrancy=natural|muted|macaron|vivid] [--harmony=split|analogous|complementary|triadic|monochrome] [--undertow=0.012] [--ansi] [--json] [--refresh] [--offline]
Synthesizes OKLCH gamut-cusp UI palettes (--derive / --scheme) or searches 526 traditional colors from zhongguose.com (cached locally at ${cacheFile()}).`);
    process.exit(0);
  }
  const all = isHex && (deriveMode || schemeMode)
    ? (existsSync(opt('colors-file') || process.env.UI_CHINESE_COLORS_PATH || cacheFile())
      ? await chinese({ file: opt('colors-file'), allowNetwork: false }).catch(() => [])
      : [])
    : await chinese({ file: opt('colors-file'), refresh, allowNetwork: !offline });

  if (deriveMode) {
    const q = key.toLowerCase();
    const matched = isHex ? { name: key, pinyin: 'hex', hex: q } : all.find((c) => c.name === key || c.pinyin.toLowerCase() === q) ?? all.find((c) => c.name.includes(key) || c.pinyin.toLowerCase().includes(q));
    if (!matched) { console.error(`No matching color found: ${key}`); process.exit(1); }
    const out = derivePalette(matched.hex, { ...options, catalog: all });
    if (asJson) {
      console.log(JSON.stringify({ seedName: matched.name, ...out, ...(!isHex && { attribution: credit }) }, null, 2));
    } else {
      console.log(`Algorithmic OKLCH Palette · ${matched.name} (${matched.hex})  weight=${out.meta.weight}  vibrancy=${out.meta.vibrancy}  harmony=${out.meta.harmony}  polarity=${out.meta.polarity}`);
      console.log(`Gamut cusp: L=${out.meta.cusp.l} C=${out.meta.cusp.c}  Contrasts: primary=${out.meta.contrast.primaryOnFg}:1  body=${out.meta.contrast.textOnBg}:1  muted=${out.meta.contrast.mutedOnBg}:1  sidebar=${out.meta.contrast.sidebarText}:1`);
      console.log('\nHarmony fills: ' + [1, 2, 3, 4, 5].map((i) => {
        const hex = out.tokens.active[`chart-${i}-fill`];
        return chip(hex) + hex;
      }).join('  '));
      console.log('\nPerceptual 11-step ramp:');
      if (useAnsi) console.log('  ' + out.ramp.map((r) => { const [R, G, B] = rgb(r.hex); const fg = r.contrastWhite >= 4.5 ? '255;255;255' : '18;24;34'; return `\x1b[48;2;${R};${G};${B}m\x1b[38;2;${fg}m ${String(r.step).padEnd(4)}\x1b[0m`; }).join(''));
      console.log('  ' + out.ramp.map((r) => `${r.step}:${r.hex}`).join('  '));
      console.log('\nActive UI semantic tokens:');
      for (const k of ['background', 'card', 'sidebar', 'sidebar-foreground', 'foreground', 'muted-foreground', 'border', 'primary', 'primary-foreground', 'destructive', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5']) {
        console.log(`  ${chip(out.tokens.active[k])}--${k.padEnd(22)} ${out.tokens.active[k]}`);
      }
      if (!isHex) console.log(`\n${credit}`);
    }
    process.exit(0);
  }

  const range = families[key];
  const hit = isHex ? [{ name: key, pinyin: 'hex', hex: key.toLowerCase(), ...oklch(key.toLowerCase()) }]
    : key === 'surface' ? all.filter((c) => use(c) === ROLES[4] || (contrast(c.hex, '#ffffff') >= 10 && c.c <= 0.09))
    : key === 'dark' ? all.filter((c) => (contrast(c.hex, '#ffffff') >= 9.5 && c.l <= 0.36) || (c.c >= 0.13 && c.l >= 0.45 && c.l <= 0.72))
    : key === 'pink' ? all.filter((c) => c.c >= 0.03 && c.c < 0.18 && c.l >= 0.55 && inHue(c.h, families.pink))
    : key === 'red' ? all.filter((c) => c.c >= 0.05 && (inHue(c.h, families.red) || (c.h >= 42 && c.h < 50 && c.name.includes('\u7ea2'))) && !(c.l >= 0.74 && c.c < 0.14))
    : range ? all.filter((c) => (c.l < 0.36 ? c.c >= 0.024 : c.c >= 0.04) && inHue(c.h, range) && (key !== 'brown' || c.l < 0.6) && (key !== 'orange' || c.l >= 0.55))
      : all.filter((c) => c.name.includes(key) || c.pinyin.toLowerCase().includes(key.toLowerCase()));
  if (!hit.length) { console.error(`No matching color found: ${key}`); process.exit(1); }
  if (schemeMode) {
    const seeds = [...hit].sort((a, b) => {
      const exactA = a.name === key || a.pinyin.toLowerCase() === key.toLowerCase() ? 1 : 0;
      const exactB = b.name === key || b.pinyin.toLowerCase() === key.toLowerCase() ? 1 : 0;
      return exactB - exactA || b.c - a.c;
    }).slice(0, 3);
    for (const seed of seeds) {
      console.log(`\n5-Stop Tonal Scheme · ${seed.name} (${seed.pinyin}) ${seed.hex}`);
      for (const s of schemeFrom(seed.hex, all, options)) {
        const ref = s.near ? `  ≈ ${s.near.name} (${s.near.hex})` : '';
        console.log(`  ${chip(s.hex)}${s.role.padEnd(5)} ${s.zh}  ${s.hex}  (${s.contrastWhite}:1 vs white)  ${s.usage}${ref}`);
      }
    }
  } else {
    const grouped = Object.groupBy(hit, use);
    for (const place of ROLES) {
      const list = grouped[place];
      if (!list?.length) continue;
      console.log(`\n${place}`);
      const sorted = [...list].sort((a, b) => (place === ROLES[1] ? a.l - b.l : b.c - a.c));
      for (const c of sorted.slice(0, 12)) console.log(`  ${chip(c.hex)}${c.hex}  ${c.name} (${c.pinyin})  ${contrast(c.hex, '#ffffff').toFixed(1)}:1 vs white`);
    }
  }
  if (all.sourcePath) console.log(`\nCache: ${all.sourcePath} (${all.fromCache ? 'local cache' : 'fetched & cached'}, ${all.length} colors)`);
  if (!isHex) console.log(credit);
}
