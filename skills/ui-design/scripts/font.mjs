#!/usr/bin/env node
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const [page, family, weight, text] = args.filter(s => !s.startsWith('--'));
const local = args.find(s => s.startsWith('--local='))?.slice(8);
const network = args.includes('--allow-network');
const stop = msg => { console.error(msg); process.exit(2); };
if (!page || !family || !/^[\p{L}\p{N} _.-]+$/u.test(family) || !/^(?:[1-9]\d{0,2}|1000)$/.test(weight)) {
  stop('用法: node font.mjs 页面.html "字体名" 字重 --local=字体.woff2；公开文字经许可才可用 "展示文字" --allow-network');
}
if (network && (args.includes('--offline') || local !== undefined)) stop('本地或离线模式禁止外发文字');
if (!network && !local) stop('默认离线，不会外发文字。使用系统字体或 --local=字体.woff2');
const dest = lstatSync(page);
if (!dest.isFile() || dest.nlink !== 1) stop('页面必须是独立普通文件');
const html = readFileSync(page, 'utf8');
async function download() {
  if (!text) stop('联网子集需要已授权的公开文字');
  const query = new URLSearchParams({ family: family + ':wght@' + weight, text: [...new Set(text)].join('') });
  const get = async url => {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' }, redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res;
  };
  const css = await (await get('https://fonts.googleapis.com/css2?' + query)).text();
  const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)];
  if (urls.length !== 1) stop('字体资源不唯一或不受支持，请改用本地 WOFF2');
  return Buffer.from(await (await get(urls[0][1])).arrayBuffer());
}
let data;
if (local) data = readFileSync(local);
else {
  try { data = await download(); }
  catch { stop('下载字体失败，页面未修改。请使用本地 WOFF2 或系统字体。'); }
}
if (data.length < 48 || data.toString('ascii', 0, 4) !== 'wOF2' || data.readUInt32BE(8) !== data.length) stop('无效的 WOFF2 数据，页面未修改');
const name = family.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
const old = new RegExp('@font-face \\{ font-family: "' + name + '"; font-weight: ' + weight + ';[^}]*\\}\\n?');
const face = '@font-face { font-family: "' + family + '"; font-weight: ' + weight + '; font-display: swap; src: url(data:font/woff2;base64,' + data.toString('base64') + ') format("woff2"); }\n';
const style = /<style(?![^>]*tailwindcss)[^>]*>/i;
let next;
if (old.test(html)) next = html.replace(old, () => face);
else if (style.test(html)) next = html.replace(style, m => m + '\n' + face);
else if (/<\/head>/i.test(html)) next = html.replace(/<\/head>/i, () => '<style>\n' + face + '</style>\n</head>');
else stop('找不到样式表或 head，页面未修改');
if (html !== next) writeFileSync(page, next);
const fallback = html.includes('--font-sans') ? 'var(--font-sans)' : '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
console.log('已嵌入「' + family + '」' + weight + '，' + Math.round(data.length/1024) + ' KB。用法: font-family: "' + family + '", ' + fallback + '; font-weight: ' + weight + ';');
