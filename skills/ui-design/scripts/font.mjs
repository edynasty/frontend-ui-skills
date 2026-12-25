#!/usr/bin/env node
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const [page, family, weight, text] = args.filter(s => !s.startsWith('--'));
const local = args.find(s => s.startsWith('--local='))?.slice(8);
const network = args.includes('--allow-network');
const stop = msg => { console.error(msg); process.exit(2); };
if (!page || !family || !/^[\p{L}\p{N} _.-]+$/u.test(family) || !/^(?:[1-9]\d{0,2}|1000)$/.test(weight)) {
  stop('Usage: node font.mjs page.html "Font Family" weight --local=font.woff2; for authorized public text only, pass "display text" --allow-network');
}
if (network && (args.includes('--offline') || local !== undefined)) stop('Local or offline mode forbids sending text over the network');
if (!network && !local) stop('Offline by default; no text will be sent over the network. Use system fonts or --local=font.woff2');
const dest = lstatSync(page);
if (!dest.isFile() || dest.nlink !== 1) stop('Target page must be a standalone regular file');
const html = readFileSync(page, 'utf8');
async function download() {
  if (!text) stop('Online subsetting requires authorized public display text');
  const query = new URLSearchParams({ family: family + ':wght@' + weight, text: [...new Set(text)].join('') });
  const get = async url => {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' }, redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res;
  };
  const css = await (await get('https://fonts.googleapis.com/css2?' + query)).text();
  const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)];
  if (urls.length !== 1) stop('Font response is ambiguous or unsupported; use a local WOFF2 file instead');
  return Buffer.from(await (await get(urls[0][1])).arrayBuffer());
}
let data;
if (local) data = readFileSync(local);
else {
  try { data = await download(); }
  catch { stop('Font download failed; page was not modified. Use a local WOFF2 or system fonts.'); }
}
if (data.length < 48 || data.toString('ascii', 0, 4) !== 'wOF2' || data.readUInt32BE(8) !== data.length) stop('Invalid WOFF2 data; page was not modified');
const name = family.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
const old = new RegExp('@font-face \\{ font-family: "' + name + '"; font-weight: ' + weight + ';[^}]*\\}\\n?');
const face = '@font-face { font-family: "' + family + '"; font-weight: ' + weight + '; font-display: swap; src: url(data:font/woff2;base64,' + data.toString('base64') + ') format("woff2"); }\n';
const style = /<style(?![^>]*tailwindcss)[^>]*>/i;
let next;
if (old.test(html)) next = html.replace(old, () => face);
else if (style.test(html)) next = html.replace(style, m => m + '\n' + face);
else if (/<\/head>/i.test(html)) next = html.replace(/<\/head>/i, () => '<style>\n' + face + '</style>\n</head>');
else stop('Could not find a <style> tag or </head>; page was not modified');
if (html !== next) writeFileSync(page, next);
const fallback = html.includes('--font-sans') ? 'var(--font-sans)' : '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
console.log('Embedded "' + family + '" ' + weight + ' (' + Math.round(data.length / 1024) + ' KB). Usage: font-family: "' + family + '", ' + fallback + '; font-weight: ' + weight + ';');
