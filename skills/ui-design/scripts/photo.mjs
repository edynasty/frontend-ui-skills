#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { photos } = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../vendor/photos.json'), 'utf8'));
const [cmd, ...rest] = process.argv.slice(2);
const opt = (name) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const words = rest.filter((a) => !a.startsWith('--')).join(' ').toLowerCase().split(/[\s,]+/).filter(Boolean);

if (cmd === 'find' && words.length) {
  const shape = opt('shape'), tone = opt('tone');
  const hits = photos.map((p, i) => {
    const tags = p.tags.join(' ').toLowerCase(), text = `${p.subject} ${p.cat}`.toLowerCase();
    return { p, i, score: words.reduce((n, w) => n + (tags.includes(w) ? 2 : 0) + (text.includes(w) ? 1 : 0), 0) + p.q / 10 };
  }).filter(({ p, score }) => score >= 1 && (!shape || (shape === 'wide' ? p.w > p.h * 1.2 : p.h > p.w * 1.1)) && (!tone || p.tone === tone))
    .sort((a, b) => b.score - a.score).slice(0, 12);
  if (!hits.length) { console.log('No matches found. Try broader English keywords such as coffee, mountain, desk, or street. If nothing fits, use a layout that does not rely on photography.'); process.exit(1); }
  for (const { p, i } of hits) console.log(`${String(i).padStart(3)}  ${(p.w > p.h ? 'wide' : 'tall').padEnd(4)} ${p.tone.padEnd(5)} ${p.temp.padEnd(7)} ${p.color}  ${p.subject}`);
} else if (cmd === 'get' && /^\d+$/.test(rest[0] ?? '') && rest[1]) {
  const p = photos[+rest[0]], file = resolve(rest[1]), width = Math.min(p.w, +(opt('width') ?? 1600));
  mkdirSync(dirname(file), { recursive: true });
  const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.id)}?width=${width}`;
  execFileSync('curl', ['-fsSL', '--retry', '4', '--retry-all-errors', '-m', '90', '-A', 'ui-design-skill/5 (design tool)', '-o', file, url], { stdio: ['ignore', 'ignore', 'inherit'] });
  if (!existsSync(file) || statSync(file).size < 5000) { console.error('Download failed; try another photo.'); process.exit(1); }
  if (process.platform === 'darwin') execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '78', file, '--out', file], { stdio: 'ignore' });
  console.log(`${rest[1]}  ${width}×${Math.round((p.h * width) / p.w)}  ${Math.round(statSync(file).size / 1024)} KB\nFocal point: ${p.fp ? `object-position: ${Math.round((p.fp[0] ?? 0.5) * 100)}% ${Math.round((p.fp[1] ?? 0.5) * 100)}%` : 'center'}\nFooter credit: Photo by ${p.author}, ${p.license}, ${p.page}`);
} else {
  console.log(`Usage:
  node photo.mjs find <keywords...> [--shape=wide|tall] [--tone=light|mid|dark]
  node photo.mjs get <index> <output.jpg> [--width=1600]

All photos come from Wikimedia Commons and allow commercial use with attribution in the footer.`);
  process.exit(cmd ? 2 : 0);
}
