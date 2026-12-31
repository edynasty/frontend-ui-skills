#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cliche } from './color.mjs';
import { scanScrollers } from './scan.mjs';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));
const opt = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
if (!target) {
  console.error('Usage: node look.mjs <file[#section] or URL> [--out=dir] [--widths=1440,375] [--click=selector]... [--full] [--max-frames=120] [--expect=visible-selector] [--json] [--allow-stock]');
  process.exit(2);
}
const hashAt = target.indexOf('#');
const pathPart = hashAt < 0 ? target : target.slice(0, hashAt);
const hash = hashAt < 0 ? '' : target.slice(hashAt + 1);
const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(pathPart)).href + (hash ? `#${hash}` : '');
if (!/^https?:/.test(target) && !existsSync(resolve(pathPart))) {
  console.error(`File not found: ${resolve(pathPart)}`);
  process.exit(2);
}
const output = opt('out');
const out = output ? resolve(output) : mkdtempSync(join(tmpdir(), 'ui-shots-'));
const widths = opt('widths', '1440,375').split(',').map(Number);
const clicks = args.filter((a) => a.startsWith('--click=')).map((a) => a.slice(8));
const full = args.includes('--full');
const json = args.includes('--json');
const reports = [];
const expect = opt('expect');
const limit = Number(opt('max-frames', full ? '120' : '9'));
if (!Number.isSafeInteger(limit) || limit < 1 || widths.some(w => !Number.isInteger(w) || w < 1 || w > 8192)) {
  console.error('Widths must be integers in 1-8192, and --max-frames must be a positive integer'); process.exit(2);
}
const allowStock = args.includes('--allow-stock');
mkdirSync(out, { recursive: true });

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => p && existsSync(p));
if (!chrome) {
  console.error('Chrome not found. Set CHROME_PATH to your Chromium executable.');
  process.exit(2);
}

const audit = (allowStock = false) => {
  const vw = innerWidth, vh = innerHeight;
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const known = {};
  const rgb = (s) => {
    if (/^rgb/.test(s)) return s.match(/[\d.]+/g).map(Number);
    if (!known[s]) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = s; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; known[s] = [d[0], d[1], d[2], d[3] / 255]; }
    return known[s];
  };
  const alpha = (c) => (c.length > 3 ? c[3] : 1);
  const hex = (c) => '#' + c.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  const lum = (c) => { const f = c.slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const hsl = (c) => { const [r, g, b] = c.map((n) => n / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l, d]; };
  const vis = { checkOpacity: true, opacityProperty: true, checkVisibilityCSS: true, visibilityProperty: true };
  const seen = (el, cs, r) => r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && (!el.checkVisibility || el.checkVisibility(vis));
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
  const tag = (el, text) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''} "${(text ?? el.textContent).trim().replace(/\s+/g, ' ').slice(0, 16)}"`;
  const ground = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = rgb(s.backgroundColor); if (alpha(c) > 0.95) return c; if (alpha(c) > 0) return null; if (s.position === 'fixed' || s.position === 'absolute') { if (!e.parentElement) break; } } const page = rgb(getComputedStyle(document.body).backgroundColor); return alpha(page) > 0.95 ? page : [255, 255, 255]; };
  const isBox = (cs, r) => {
    if (r.width < 140 || r.height < 56 || r.width > vw * 0.96 || r.width * Math.min(r.height, vh) > vw * vh * 0.6) return false;
    const line = ['Top', 'Right', 'Bottom', 'Left'].every((k) => parseFloat(cs[`border${k}Width`]) > 0 && alpha(rgb(cs[`border${k}Color`])) > 0);
    return line || cs.boxShadow !== 'none';
  };
  const stock = { '#0D6EFD': 'Bootstrap blue', '#198754': 'Bootstrap green', '#DC3545': 'Bootstrap red', '#FFC107': 'Bootstrap yellow', '#6C757D': 'Bootstrap gray', '#F8F9FA': 'Bootstrap light gray', '#212529': 'Bootstrap dark', '#2563EB': 'Tailwind blue', '#3B82F6': 'Tailwind blue', '#1D4ED8': 'Tailwind blue', '#6366F1': 'Tailwind indigo', '#4F46E5': 'Tailwind indigo', '#8B5CF6': 'Tailwind violet', '#7C3AED': 'Tailwind violet', '#10B981': 'Tailwind green', '#059669': 'Tailwind green', '#16A34A': 'Tailwind green', '#22C55E': 'Tailwind green', '#F59E0B': 'Tailwind amber', '#D97706': 'Tailwind amber', '#EF4444': 'Tailwind red', '#DC2626': 'Tailwind red', '#F3F4F6': 'Tailwind gray surface', '#F9FAFB': 'Tailwind gray surface', '#F8FAFC': 'Tailwind gray surface', '#F1F5F9': 'Tailwind gray surface', '#111827': 'Tailwind dark', '#1F2937': 'Tailwind dark', '#0F172A': 'Tailwind dark', '#1E293B': 'Tailwind dark', '#6B7280': 'Tailwind muted gray', '#64748B': 'Tailwind muted gray', '#1677FF': 'Ant blue', '#409EFF': 'Element blue', '#D97757': 'Claude terracotta' };
  const sizes = {}, radii = {}, hues = {}, hits = {}, families = new Set();
  const small = [], nested = [], pills = [], track = [], caps = [], emoji = [], gradText = [], wide = [], sliced = [], stripes = [];
  const boxes = [], dots = [], faces = [], serial = [], covered = [], clash = [], tiny = [], faint = [], thin = [], fills = {}, solid = [], lines = [];
  let bold = 0, texts = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('svg') && el.tagName !== 'svg') continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!seen(el, cs, r)) continue;
    if (r.width <= 1.5 || r.height <= 1.5 || cs.clipPath === 'inset(50%)') continue;
    const text = own(el), fg = rgb(cs.color), bg = rgb(cs.backgroundColor);
    for (const c of [text ? fg : null, alpha(bg) > 0.5 ? bg : null]) {
      if (!c) continue;
      const name = stock[hex(c)];
      if (name) hits[`${name} ${hex(c)}`] = (hits[`${name} ${hex(c)}`] || 0) + 1;
      const [h, , , d] = hsl(c);
      if (d > 0.28) { const k = Math.round(h / 40) % 9; hues[k] = (hues[k] || 0) + 1; }
    }
    if (text) {
      texts++;
      if (+cs.fontWeight >= 600) bold++;
      const fs = Math.round(parseFloat(cs.fontSize) * 10) / 10;
      sizes[fs] = (sizes[fs] || 0) + 1;
      families.add(cs.fontFamily.split(',')[0].replace(/["']/g, ''));
      const cjk = /[\u4e00-\u9fff]/.test(text);
      if (/\s[·•|]\s|\d\s*·|·\s*\d/.test(text)) dots.push(tag(el, text));
      if (/^[\u4e00-\u9fff]$/.test(text) && parseFloat(cs.borderTopLeftRadius) > 0 && alpha(bg) > 0.05 && r.width < 80) faces.push(tag(el, text));
      if (/^0\d$/.test(text) && r.top + scrollY > 40) serial.push(tag(el, el.parentElement.textContent));
      const span = document.createRange();
      span.selectNodeContents(el);
      const t = span.getBoundingClientRect();
      if (cjk && text.length >= 6 && t.width < fs * 3.2 && t.height > fs * 4 && !/vertical/.test(cs.writingMode)) thin.push(tag(el, text));
      if (fs < 12) tiny.push(`${tag(el, text)} ${fs}px`);
      const pad = Math.max(0, ((span.getClientRects()[0]?.height ?? 0) - fs * 0.8) / 2);
      if (t.width > 1) lines.push({ el, fs, text, top: t.top + scrollY + pad, bottom: t.bottom + scrollY - pad, left: t.left, right: t.right });
      if (cjk && fs < 40 && parseFloat(cs.letterSpacing) < 0) track.push(tag(el, text));
      if (cs.textTransform === 'uppercase' && /[a-z]/i.test(text) && parseFloat(cs.letterSpacing) > 0.4) caps.push(tag(el, text));
      if (/\p{Extended_Pictographic}/u.test(text.replace(/[©®™↔↕✓✔✕✖]/g, ''))) emoji.push(tag(el, text));
      if ((cs.webkitBackgroundClip || cs.backgroundClip) === 'text') gradText.push(tag(el, text));
      const rad = parseFloat(cs.borderTopLeftRadius);
      const chip = r.height <= 30 && r.width <= 130 && text.length <= 8 && rad >= 3 && !el.closest('button,a,input,select,label,kbd') && (alpha(bg) > 0.05 || parseFloat(cs.borderTopWidth) > 0);
      if (chip) pills.push(tag(el, text));
    }
    if (alpha(bg) > 0.9 && r.width * r.height > 1500 && r.width < vw * 0.6) solid.push({ el, c: hex(bg), top: r.top });
    if (alpha(bg) > 0.9 && el.matches('button,a,[role="button"],input[type="submit"]')) fills[hex(bg)] = (fills[hex(bg)] || 0) + r.width * r.height;
    const rad = parseFloat(cs.borderTopLeftRadius);
    if (rad > 0 && !cs.borderTopLeftRadius.includes('%') && rad < Math.min(r.width, r.height) / 2 - 0.5 && r.width > 20) radii[Math.round(rad)] = (radii[Math.round(rad)] || 0) + 1;
    if (isBox(cs, r)) {
      boxes.push(el);
      let p = el.parentElement;
      while (p && !boxes.includes(p)) p = p.parentElement;
      if (p && !/absolute|fixed/.test(cs.position) && !el.closest('.tabbar') && !el.matches('input,select,textarea,button,dialog,nav') && !el.closest('dialog,[role="dialog"]')) nested.push(`${tag(el)} inside ${tag(p)}`);
    }
    if (el.tagName === 'LABEL' && r.height >= 32 && el.querySelector('input[type="radio"]') && !el.querySelector(':checked,:disabled') && cs.boxShadow === 'none') {
      const base = ground(el.parentElement), inner = [el, ...el.children].find((k) => alpha(rgb(getComputedStyle(k).backgroundColor)) > 0.9);
      const edge = [el, ...el.children].some((k) => { const s = getComputedStyle(k); return parseFloat(s.borderTopWidth) > 0 && alpha(rgb(s.borderTopColor)) > 0.1 && base && ratio(rgb(s.borderTopColor), base) > 1.15; });
      const shown = [...el.querySelectorAll('input[type="radio"]')].some((k) => +getComputedStyle(k).opacity > 0.1 && k.getBoundingClientRect().width > 8 && k.getBoundingClientRect().width < 40);
      const mark = [...el.children].some((k) => k.querySelector('svg') && alpha(rgb(getComputedStyle(k).backgroundColor)) > 0.08);
      if (base && !edge && !shown && !mark && (!inner || ratio(rgb(getComputedStyle(inner).backgroundColor), base) < 1.08)) faint.push(tag(el));
    }
    const left = parseFloat(cs.borderLeftWidth);
    if (left >= 3 && !parseFloat(cs.borderRightWidth) && r.height > 28) stripes.push(tag(el));
    if (el.matches('a[href],button,input:not([type="hidden"]),select,textarea,[role="button"],[role="tab"]')) {
      const hit = (el.closest('label') ?? el.closest('.input-group') ?? el.labels?.[0])?.getBoundingClientRect() ?? r;
      if (el.matches(':disabled,[aria-disabled="true"]')) continue;
      const min = vw < 600 || matchMedia('(pointer: coarse)').matches ? 44 : 24;
      const inline = el.matches('a[href]') && cs.display === 'inline' && el.closest('p, [class*=prose]');
      const width = Math.max(hit.width, r.width), height = Math.max(hit.height, r.height);
      if (!inline && (width < min - 0.5 || height < min - 0.5)) {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = min / 2 - .5;
        const fits = [-d, 0, d].every(x => [-d, 0, d].every(y => el.contains(document.elementFromPoint(cx + x, cy + y))));
        if (!fits) small.push(`${tag(el, el.textContent || el.getAttribute('aria-label') || '')} ${Math.round(width)}×${Math.round(height)}, target ${min}×${min}`);
      }
    }
    if (r.right > vw + 1 && r.left < vw) { let p = el.parentElement, cut = false; while (p) { const o = getComputedStyle(p).overflowX; if (/auto|scroll/.test(o)) { cut = true; break; } if (/hidden|clip/.test(o)) { cut = true; if ((text || cs.backdropFilter !== 'none' || el.matches('button,input,select,textarea')) && cs.position !== 'fixed' && p.getBoundingClientRect().right <= vw + 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) sliced.push(tag(el, text)); break; } p = p.parentElement; } if (!cut) wide.push(tag(el)); }
  }
  const plate = (el, other) => { for (let e = el; e && !e.contains(other); e = e.parentElement) if (alpha(rgb(getComputedStyle(e).backgroundColor)) > 0.7 || getComputedStyle(e).backdropFilter !== 'none') return true; return false; };
  const meet = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 4 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 4;
  const words = [...document.querySelectorAll('svg text')].filter((el) => el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false).map((el) => { const r = el.getBoundingClientRect(); const pad = r.height > r.width ? 0 : r.height * 0.2; return { el, left: r.left, right: r.right, top: r.top + scrollY + pad, bottom: r.bottom + scrollY - pad }; });
  const all = [...lines, ...words].filter((l) => l.right > 0 && l.left < vw);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const p = all[i], q = all[j];
    const title = p.el.closest('h1,h2');
    if (title && title === q.el.closest('h1,h2')) continue;
    if (!meet(p, q) || p.el.contains(q.el) || q.el.contains(p.el) || plate(p.el, q.el) || plate(q.el, p.el)) continue;
    clash.push(`${tag(p.el)} and ${tag(q.el)}`);
  }
  const shapes = [...document.querySelectorAll('svg :is(circle,ellipse,path,rect,polyline,polygon,line)')].flatMap((el) => {
    if (el.closest('defs,button,a,label,clipPath,mask,pattern') || !el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) return [];
    const cs = getComputedStyle(el), m = el.getScreenCTM()?.inverse();
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    const ink = (v, k) => (/^(none|url)/.test(v) ? null : [...rgb(v).slice(0, 3), alpha(rgb(v)) * k * o]);
    return m ? [{ el, m, r: el.getBoundingClientRect(), fill: ink(cs.fill, +cs.fillOpacity), stroke: ink(cs.stroke, +cs.strokeOpacity) }] : [];
  });
  for (const l of lines) {
    if (l.fs >= 30) continue;
    const g = ground(l.el) ?? [255, 255, 255], top = l.top - scrollY, bottom = l.bottom - scrollY;
    const strong = (c) => c && ratio(c.slice(0, 3).map((n, i) => n * c[3] + g[i] * (1 - c[3])), g) > 1.8;
    const hit = shapes.some((s) => {
      if (s.r.right < l.left || s.r.left > l.right || s.r.bottom < top || s.r.top > bottom || s.el.contains(l.el) || l.el.contains(s.el) || plate(l.el, s.el)) return false;
      const f = strong(s.fill), k = strong(s.stroke);
      if (!f && !k) return false;
      for (let x = 1; x < 24; x++) for (const y of [0.3, 0.5, 0.7]) {
        const pt = new DOMPoint(l.left + ((l.right - l.left) * x) / 24, top + (bottom - top) * y).matrixTransform(s.m);
        if ((f && s.el.isPointInFill(pt)) || (k && s.el.isPointInStroke(pt))) return true;
      }
      return false;
    });
    if (hit) covered.push(tag(l.el));
  }
  const hollow = [...document.querySelectorAll('svg path')].filter((p) => !p.closest('defs,clipPath,mask,pattern,symbol') && p.closest('svg').checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) && p.getTotalLength() === 0).map((p) => p.id || p.getAttribute('class') || 'path');
  const trio = [];
  for (const p of document.body.querySelectorAll('*')) {
    const kids = [...p.children].filter((k) => k.getBoundingClientRect().width > 150);
    if (kids.length < 3 || kids.length > 6) continue;
    const rects = kids.map((k) => k.getBoundingClientRect());
    const row = rects.every((r) => Math.abs(r.top - rects[0].top) < 2 && Math.abs(r.width - rects[0].width) < 4);
    if (row && kids.every((k) => isBox(getComputedStyle(k), k.getBoundingClientRect()) || (alpha(rgb(getComputedStyle(k).backgroundColor)) > 0.05 && parseFloat(getComputedStyle(k).borderTopLeftRadius) > 0)) && kids.every((k) => !k.matches('button,a,input,label') && !k.querySelector('input[type="radio"],input[type="checkbox"]'))) trio.push(`${kids.length} equal-width boxes: ${kids.map((k) => k.textContent.trim().replace(/\s+/g, ' ').slice(0, 8)).join(' / ')}`);
  }
  const grounds = {};
  for (let x = 1; x < 12; x++) for (let y = 1; y < 9; y++) {
    const e = document.elementFromPoint((vw * x) / 12, (vh * y) / 9);
    const g = e && ground(e);
    if (g) grounds[hex(g)] = (grounds[hex(g)] || 0) + 1;
  }
  const most = (m) => Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const bgHex = most(grounds);
  const accentHex = most(Object.fromEntries(Object.entries(fills).filter(([c]) => c !== bgHex && hsl([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))[3] > 0.12)));
  const loud = accentHex ? solid.filter((s) => s.c === accentHex && s.top < vh && !solid.some((o) => o !== s && o.c === accentHex && o.el.contains(s.el))) : [];
  const tight = lines.filter((l) => l.el.matches('h1,h2')).flatMap((l) => {
    const near = lines.filter((o) => o.el.closest('dialog') === l.el.closest('dialog') && !l.el.contains(o.el) && !o.el.contains(l.el) && o.bottom <= l.top + 2 && l.top - o.bottom < 16 && o.right > l.left && o.left < l.right && o.fs < l.fs);
    return near.length ? [tag(l.el)] : [];
  });
  const glass = [...document.querySelectorAll('*')].filter((el) => { const r = el.getBoundingClientRect(); return getComputedStyle(el).backdropFilter !== 'none' && r.width > 30 && r.height > 30 && r.top < vh && r.bottom > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); });
  const stacked = glass.filter((el) => glass.some((o) => o !== el && o.contains(el)));
  const pinned = (el) => { for (let e = el; e; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
  const kicker = lines.filter((l) => l.fs >= 30 && l.el.closest('h1,h2')).flatMap((l) => lines.filter((o) => o.fs <= 18 && o.text.length <= 24 && !o.el.closest('nav,a,button,h1,h2,svg') && !pinned(o.el) && o.bottom <= l.top + 2 && l.top - o.bottom < 72 && o.left < l.right && Math.abs(o.left - l.left) < 60).map((o) => tag(o.el, o.text)));
  const cropped = vw < 1200 ? [] : [...document.querySelectorAll('svg,img')].filter((e) => { const r = e.getBoundingClientRect(); const whole = e.tagName === 'svg' || getComputedStyle(e).objectFit === 'contain'; return whole && r.width * r.height > vw * vh * 0.12 && r.height < vh * 1.6 && r.top < vh * 0.8 && r.bottom > vh + r.height * 0.15; }).map((e) => tag(e));
  const broken = [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.getAttribute('src'));
  const holes = (document.body.innerText + document.title).match(/\[Sample[^\]]*\]/g) ?? [];
  const src = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => r.cssText); } catch { return []; } }).join('\n');
  const moves = /transition|animation/.test(src);
  const cut = (a, n = 6) => [...new Set(a)].slice(0, n).join('; ') + (new Set(a).size > n ? `; ${new Set(a).size} total` : '');
  const fix = [], check = [];
  const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (texts < 3) fix.push('Page is nearly empty and rendered no content. Check for unclosed <style> or <script> tags or truncated output.');
  if (holes.length) fix.push(`Starter sample placeholders have not been replaced: ${cut(holes)}`);
  if (broken.length) fix.push(`Image failed to load: ${cut(broken)}`);
  if (extra > 0) fix.push(`Horizontal overflow of ${extra}px: ${cut(wide)}`);
  if (sliced.length) fix.push(`Clipped at the right viewport edge: ${cut(sliced, 4)}. Use minmax(0, 1fr) for grid tracks or allow wrapping.`);
  if (small.length) fix.push(`hit target too small: ${cut(small)}`);
  if (track.length) check.push(`Negative letter-spacing used on CJK text: ${cut(track)}`);
  if (!allowStock && Object.keys(hits).length) check.push(`Used stock framework color: ${cut(Object.keys(hits), 10)}`);
  if (dots.length > 2) check.push(`${dots.length} instances of dot/pipe-joined metadata; switch to commas, line breaks, or columns: ${cut(dots, 4)}`);
  if (serial.length > 1) check.push(`Decorative 01/02 numbering beside headings: ${cut(serial, 4)}. Remove unless representing ordered steps.`);
  if (hollow.length) fix.push(`Empty SVG path(s) did not draw: ${cut(hollow)}. Verify path generation scripts ran.`);
  if (thin.length) fix.push(`CJK text squeezed into a narrow column: ${cut(thin, 4)}. Check grid track widths and child count.`);
  const control = '.btn, button, select, .input-group, .tabs, input:not([type="checkbox"], [type="radio"], [type="range"], [type="hidden"])';
  const uneven = [...new Set([...document.querySelectorAll(control)].map((el) => el.parentElement))].flatMap((row) => {
    if (!/flex|grid/.test(getComputedStyle(row).display) || row.closest('[role="tablist"], .input-group, .tabbar, nav, dialog:not([open])')) return [];
    const kids = [...row.children].filter((k) => k.matches(control)).map((el) => ({ el, r: el.getBoundingClientRect(), cs: getComputedStyle(el) })).filter((k) => seen(k.el, k.cs, k.r) && k.r.height < 64 && (alpha(rgb(k.cs.backgroundColor)) > 0.03 || parseFloat(k.cs.borderTopWidth) > 0 || k.el.matches('.tabs')));
    const pair = kids.flatMap((a, i) => kids.slice(i + 1).filter((b) => a.r.top < b.r.bottom && b.r.top < a.r.bottom && Math.abs(a.r.height - b.r.height) > 1).map((b) => [a, b]))[0];
    return pair ? [`${tag(pair[0].el)} ${Math.round(pair[0].r.height)}px vs ${tag(pair[1].el)} ${Math.round(pair[1].r.height)}px`] : [];
  });
  if (uneven.length) check.push(`Controls in the same row have mismatched heights: ${cut(uneven)}`);
  if (tiny.length) check.push(`Text smaller than 12px: ${cut(tiny)}`);
  if (clash.length) fix.push(`Overlapping text elements: ${cut(clash, 4)}`);
  if (covered.length) fix.push(`Body text overlaps an SVG graphic: ${cut(covered, 4)}. Move the graphic or place text in clear space.`);
  if (tight.length) check.push(`Heading sits too close to text above; add at least 24px gap or remove eyebrow label: ${cut(tight)}`);
  if (kicker.length) check.push(`Small eyebrow label above a large heading: ${cut(kicker, 4)}. Remove it and move useful info into the subtitle.`);
  if (cropped.length) check.push(`Hero visual is cropped by the bottom fold: ${cut(cropped, 2)}. Size the hero to one viewport and let the visual fill the remaining height.`);
  if (Object.keys(sizes).length > 12) check.push(`${Object.keys(sizes).length} distinct font sizes; consolidate to 8 or fewer: ${Object.keys(sizes).join(', ')}`);
  if (loud.length > 2) check.push(`${loud.length} solid blocks use accent ${accentHex} above the fold (max 2): ${cut(loud.map((s) => tag(s.el)))}. Use a subtle fill + border for selected states.`);
  if (gradText.length) check.push(`Gradient text detected: ${cut(gradText)}`);
  if (emoji.length) check.push(`Emoji used as UI icon: ${cut(emoji)}`);
  if (trio.length) check.push(`Row of equal-width cards: ${cut(trio, 3)}`);
  if (nested.length) check.push(`Nested bordered/shadowed boxes: ${cut(nested, 4)}`);
  if (stacked.length) check.push(`Glass nested inside glass: ${cut(stacked.map((e) => tag(e)), 4)}. Use --on-glass fills or hairlines inside glass.`);
  if (glass.length > 5) check.push(`${glass.length} glass surfaces visible (aim for 3-4): ${cut(glass.map((e) => tag(e)))}. Switch content containers to opaque fills.`);
  if (stripes.length) check.push(`Thick left accent stripe: ${cut(stripes, 4)}`);
  if (moves && !/prefers-reduced-motion/.test(src)) check.push('Animations/transitions found without a prefers-reduced-motion rule');
  if (pills.length > 3) check.push(`${pills.length} status pills/badges visible: ${cut(pills)}. Render normal states as plain text.`);
  if (faint.length) check.push(`Unselected options blend into the background: ${cut(faint, 4)}. Use a --surface fill or 1px border.`);
  if (faces.length) check.push(`${faces.length} single-character avatar/logo boxes: ${cut(faces)}. Remove or replace with real imagery.`);
  if (caps.length) check.push(`Tracked uppercase micro-heading: ${cut(caps)}`);
  if (boxes.length > 6) check.push(`${boxes.length} bordered or shadowed boxes visible; try whitespace and alignment first.`);
  if (Object.keys(sizes).length > 9 && Object.keys(sizes).length <= 12) check.push(`${Object.keys(sizes).length} distinct font sizes: ${Object.keys(sizes).join(', ')}`);
  if (Object.keys(radii).length > 5) check.push(`${Object.keys(radii).length} distinct border radii: ${Object.keys(radii).join(', ')}`);
  if (Object.keys(hues).length > 3) check.push(`High-saturation colors span ${Object.keys(hues).length} hues (more than 3 looks noisy)`);
  if (texts > 20 && bold / texts > 0.4) check.push(`${Math.round((bold / texts) * 100)}% of text nodes are bold, weakening visual hierarchy`);
  const nums = Object.keys(sizes).map(Number), maxFs = Math.max(...nums), bodyFs = Number(most(sizes));
  if (vw >= 1200 && texts > 20 && maxFs < 20) check.push(`Largest text is only ${maxFs}px; page lacks a visual focal point`);
  else if (vw >= 1200 && texts > 20 && bodyFs >= 14 && maxFs / bodyFs < 1.4) check.push(`Weak type-scale contrast (largest ${maxFs}px vs ${bodyFs}px body, ${(maxFs / bodyFs).toFixed(2)}×); step headings up for a clear reading order`);
  return { fix, check, facts: { bg: bgHex, accent: accentHex, fontSizes: sizes, radii, fonts: [...families], height: document.documentElement.scrollHeight, viewport: `${vw}×${vh}` } };
};

// Measure text contrast against rendered background pixels so photos, gradients, and glass are checked accurately.
const hideText = (on) => {
  document.getElementById('look-hide')?.remove();
  if (on) document.head.append(Object.assign(document.createElement('style'), { id: 'look-hide', textContent: '*, ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; transition: none !important; }' }));
};
const inkList = () => {
  const list = [];
  for (const el of document.body.querySelectorAll('*')) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    if (!text || el.closest('svg,script,style,:disabled,[aria-disabled="true"]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const cs = getComputedStyle(el), span = document.createRange(), first = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (cs.backgroundClip === 'text' || cs.clipPath === 'inset(50%)' || /[^\x00-\x7f]*\p{Extended_Pictographic}/u.test(text)) continue;
    span.selectNodeContents(first);
    const r = span.getClientRects()[0];
    if (!r || r.width < 4 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
    let clipped = false;
    for (let e = el.parentElement; e && !clipped; e = e.parentElement) if (getComputedStyle(e).overflowY !== 'visible') { const b = e.getBoundingClientRect(); clipped = r.top < b.top || r.bottom > b.bottom || r.left < b.left || r.right > b.right; }
    if (clipped) continue;
    // Skip text partially obscured by another layer; all four corners and the center must be exposed.
    const open = [[0.5, 0.5], [0.02, 0.1], [0.98, 0.1], [0.02, 0.9], [0.98, 0.9]].every(([x, y]) => { const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return top && (el.contains(top) || top.contains(el) || top.closest('label')?.contains(el)); });
    if (!open) continue;
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    const fs = parseFloat(cs.fontSize);
    list.push({ name: `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''} "${text.replace(/\s+/g, ' ').slice(0, 14)}"`, color: cs.color, o, need: fs >= 24 || (fs >= 18.6 && +cs.fontWeight >= 700) ? 3 : 4.5, x: r.left, y: r.top, w: r.width, h: r.height });
  }
  return list;
};
const weigh = async (src, list) => {
  const img = new Image();
  img.src = `data:image/png;base64,${src}`;
  await img.decode();
  const pen = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d', { willReadFrequently: true });
  const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  pen.drawImage(img, 0, 0);
  const lum = (c) => { const f = c.map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  return list.flatMap((t) => {
    dot.clearRect(0, 0, 1, 1); dot.fillStyle = t.color; dot.fillRect(0, 0, 1, 1);
    const c = [...dot.getImageData(0, 0, 1, 1).data], a = (c[3] / 255) * t.o, seen = [];
    for (let x = 0.5; x < 16; x++) for (const y of [0.25, 0.5, 0.75]) {
      const b = [...pen.getImageData(Math.floor(t.x + (t.w * x) / 16), Math.floor(t.y + t.h * y), 1, 1).data].slice(0, 3);
      const [p, q] = [lum(b), lum(b.map((n, i) => c[i] * a + n * (1 - a)))].sort((m, n) => n - m);
      seen.push((p + 0.05) / (q + 0.05));
    }
    const v = seen.sort((m, n) => m - n)[Math.floor(seen.length / 4)];
    return v < t.need - 0.05 ? [`${t.name} ${v.toFixed(1)}:1`] : [];
  });
};

const profile = mkdtempSync(join(tmpdir(), 'ui-look-'));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
let code = 0;
try {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await nap(100);
  await nap(100);
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  let page;
  for (let i = 0; i < 10 && !page; i++) {
    try {
      page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {}
    if (!page) await nap(100);
  }
  if (!page) throw new Error('Unable to connect to Chrome debugging port');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const waiting = new Map(), errors = [];
  let docStatus;
  const clickPoint = selector => {
    let el;
    try { el = document.querySelector(selector); } catch { return { issue: 'Invalid selector' }; }
    if (!el) return { issue: 'Control not found' };
    if (el.matches(':disabled') || el.closest('[aria-disabled="true"], [inert]')) return { issue: 'Control is disabled' };
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return { issue: 'Control is not visible' };
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : { issue: 'Control is occluded or has no hit area' };
  };
  let loaded = () => {};
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails.text);
    if (m.method === 'Network.responseReceived' && m.params.type === 'Document' && m.params.frameId === page.id) docStatus = m.params.response.status;
    if (m.method === 'Page.loadEventFired') loaded();
  };
  const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; waiting.set(n, (m) => (m.error ? j(new Error(m.error.message)) : r(m.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  for (const w of widths) {
    const h = w < 600 ? 812 : 900;
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
    await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600 });
    const resetDone = new Promise((r) => { loaded = r; });
    await send('Page.navigate', { url: 'about:blank' });
    await Promise.race([resetDone, nap(1500)]);
    const done = new Promise((r) => { loaded = r; });
    const unknown = [];
    docStatus = undefined;
    const navigation = await send('Page.navigate', { url });
    if (navigation.errorText) unknown.push('Navigation failed: ' + navigation.errorText);
    else if (!await Promise.race([done.then(() => true), nap(8000).then(() => false)])) unknown.push('Load timed out');
    await nap(500);
    if (docStatus >= 400) unknown.push('Target page returned HTTP ' + docStatus);
    const finalUrl = await run('location.href');
    if (new URL(finalUrl).href !== new URL(url).href) unknown.push('Target URL changed; check auth state or redirects');
    for (const selector of clicks) {
      if (unknown.length) break;
      const point = await run('(' + clickPoint + ')(' + JSON.stringify(selector) + ')');
      if (point.issue) { unknown.push(point.issue + ': ' + selector); break; }
      for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      await nap(350);
    }
    if (expect && !unknown.length) {
      const visible = 'document.querySelector(' + JSON.stringify(expect) + ')?.checkVisibility({ opacityProperty: true, visibilityProperty: true })';
      let ready = false;
      for (let i = 0; i < 30 && !ready; i++) {
        ready = await run(visible);
        if (!ready) await nap(100);
      }
      if (!ready) unknown.push('Expected state did not become visible: ' + expect);
    }
    if (!unknown.length) await run('document.fonts.ready.then(() => true)');
    const report = unknown.length ? { fix: [], check: [], facts: {} } : await run('(' + audit + ')(' + allowStock + ')');
    const worn = allowStock ? '' : cliche(report.facts.bg, report.facts.accent);
    if (worn) report.check.unshift(worn);
    const files = [], dim = new Set();
    const capture = async n => {
      await nap(n === 1 ? 100 : 140);
      if (full || n === 1) {
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        const file = join(out, w + (clicks.length ? '-click' : '') + (n > 1 ? '-' + n : '') + '.png');
        writeFileSync(file, Buffer.from(data, 'base64'), { flag: 'wx' });
        files.push(file);
      }
      const list = await run('(' + inkList + ')()');
      if (!list.length) return;
      await run('(' + hideText + ')(true)');
      try {
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        for (const t of await run('(' + weigh + ')(' + JSON.stringify(data) + ',' + JSON.stringify(list) + ')')) dim.add(t);
      } finally { await run('(' + hideText + ')(false)'); }
    };
    const coverage = unknown.length ? [] : await scanScrollers(run, capture, limit);
    for (const box of coverage) if (!box.complete) unknown.push(box.target + ': ' + box.reason);
    if (dim.size) report.fix.unshift('Low text contrast: ' + [...dim].slice(0, 8).join('; '));
    reports.push({ width: w, ...report, files, coverage, unknown });
    if (!json) {
      console.log('\n== ' + w + 'px  ' + files.join('  '));
      if (unknown.length) console.log('Unverified (unknown): ' + unknown.join('; '));
      if (report.fix.length) console.log('Must fix:\n  - ' + report.fix.join('\n  - '));
      else if (!unknown.length) console.log('Must fix: none');
      if (report.check.length) console.log('Needs design review:\n  - ' + report.check.join('\n  - '));
      if (coverage.length) console.log('Scroll coverage: ' + coverage.map(b => b.target + ' ' + b.frames + ' frame(s)').join(', ') + '; ' + JSON.stringify(report.facts));
    }
    if (report.fix.length || unknown.length) code = 1;
  }
  if (errors.length) {
    if (!json) console.log('Script errors:\n  - ' + [...new Set(errors)].join('\n  - '));
    code = 1;
  }
  if (json) console.log(JSON.stringify({ reports, errors: [...new Set(errors)] }));
  ws.close();
} finally {
  proc.kill();
  await nap(300);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit(code);
