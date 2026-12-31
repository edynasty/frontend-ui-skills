# Probe: motion replay

Choose **live input** or **authored timeline**. They test different claims. Use an authorized web fixture with fixed viewport, scale, theme, locale, data and loaded fonts. Record the actual motion preference. Confirm the target state, not just a matching URL. Capture a recording or frame sequence as well as measurements. Do not patch a product to expose a clock or turn a still into proof of motion.

## Live input: catch motion that endpoints miss

Name the intended mover and the neighbors that should stay fixed. Arm [motion-anchors.js](motion-anchors.js) **before** triggering the real action. It samples viewport rectangles on animation frames in modern browsers. `probeDir` is this installed `probes` directory, `out` a new evidence directory, and `page` a Playwright page. Adapt the selectors, action and completion condition to the actual fixture.

```js
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const sample = await readFile(join(probeDir, 'motion-anchors.js'), 'utf8');
await page.evaluate(() => document.fonts.ready.then(() => true));
const selectors = ['#unit', '#index', '#tape'];
const recorder = await page.evaluateHandle(`(${sample})(${JSON.stringify(selectors)})`);
try {
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Replay', exact: true }).waitFor({ timeout: 6000 });
} finally {
  const trace = await recorder.evaluate(probe => probe.stop());
  await recorder.dispose();
  await writeFile(join(out, 'anchors.json'), JSON.stringify(trace), { flag: 'wx' });
}
```

- Each frame has elapsed `ms` and `[x,y,width,height]` boxes in CSS px in selector order. Compare **min and max over all samples** for each intended anchor and report the largest excursion with time. On the bundled rail demo the unit and index should stay fixed while the tape moves. For other controls define the invariant first. Do not report intentional travel, page scrolling, or expected resizing as jitter.
- `null` means missing, ambiguous, hidden or empty bounds. A capped trace (600 samples), lost target, unobserved motion, failed action or missing intermediate frames cannot clear a transient defect. Narrow the capture interval or use a recording. Sampling can force layout; it does not benchmark FPS, detect occlusion or prove glyph legibility.
- For counters cross a digit/group boundary in both directions, then reverse **before** settlement. For state swaps check the current accessible name, focus, final value and stale completions. For drag use bounds, cancellation and keyboard/non-drag alternatives. Repeat the task with `reducedMotion: 'reduce'` separately; confirm state still changes and no unexpected travel plays.
- A zero CLS cannot clear this: recent-input exclusions and transform-only motion can hide movement from that metric. A return to the starting position does **not** cancel eligible shifts. Identical endpoint screenshots miss the excursion either way.

### Text over moving material

Capture the same label and focus ring against bright, dark and busy moments, then check the opaque fallback with the material unavailable. Reducing motion does not disable transparency. Record the composited backdrop for each contrast measurement; a computed CSS color or an anchor trace alone cannot clear the sequence. If the fallback cannot be exercised, mark it separately as `unknown`.

```js
// Sample actual composited backdrop contrast behind `labelSelector` across scroll offsets (or replace scrollTo with window.renderAt).
for (const [i, y] of [0, 240, 520, 860].entries()) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await page.screenshot({ path: join(out, `visible-${i}-${y}.png`), animations: 'allow' });
  const box = await page.locator(labelSelector).evaluate((el) => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return { x: r.left, y: r.top, w: r.width, h: r.height, color: cs.color };
  });
  await page.addStyleTag({ content: `${labelSelector}, ${labelSelector} * { color: transparent !important; -webkit-text-fill-color: transparent !important; transition: none !important; }` });
  const bg = (await page.screenshot({ animations: 'allow' })).toString('base64');
  await page.evaluate(() => document.head.querySelector('style:last-of-type')?.remove());
  const minRatio = await page.evaluate(async ({ src, box }) => {
    const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d');
    c.drawImage(img, 0, 0);
    const fg = box.color.match(/[\d.]+/g).map(Number), a = fg[3] ?? 1;
    const lum = (rgb) => rgb.slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; })
      .reduce((s, v, k) => s + v * [0.2126, 0.7152, 0.0722][k], 0);
    const ratios = [];
    for (let k = 1; k < 12; k++) {
      const b = [...c.getImageData(Math.floor(box.x + (box.w * k) / 12), Math.floor(box.y + box.h * 0.5), 1, 1).data];
      const [hi, lo] = [lum(b), lum(b.slice(0, 3).map((n, j) => fg[j] * a + n * (1 - a)))].sort((p, q) => q - p);
      ratios.push((hi + 0.05) / (lo + 0.05));
    }
    return Number(ratios.sort((p, q) => p - q)[2].toFixed(2));
  }, { src: bg, box });
  console.log({ stop: y, minRatio });
}
```

## Authored timeline: check random access

Only use an existing, documented seek API on a trusted demo. The example below uses `ui-animation`'s offline rail, seconds and `#stage`; adapt to the host. Start paused. Verify the three times represent distinct beats. Use the same `out` setup as above.

```js
const stage = page.locator('#stage');
for (const [i, t] of [3.2, 0.4, 1.7, 3.2, 1.7, 0.4].entries()) {
  await page.evaluate(seconds => window.renderAt(seconds), t);
  await stage.screenshot({ path: join(out, `${i}-${t}.png`), animations: 'allow' });
  console.log(i, t, await stage.innerText());
}
```

For the example expect 1,008, 992 and 1,000 mm respectively. Match each repeated time by **decoded pixels, dimensions and visible state**, not timestamps in filenames or PNG metadata. Check different beats really changed and compare a moving instant on both time grids (e.g. frame 102 at 60 fps vs 204 at 120 fps). Use [visual review](../references/visual-review.md) if no image comparator is available; mark a manual comparison as such. Blank or identical images across expected changes are not a determinism pass. Diagnose wrong crop, disabled motion, asset readiness or an inactive fixture first.

Save the capture order, timing units, observed state, frames and relevant trace. Report `reproduced` for a demonstrated defect, `not-reproduced` only for exercised conditions, otherwise `unknown` with the missing evidence. Repeat under the same conditions after a fix. A seek probe does not test encoded output, real-time delivery, user input or screen-reader announcements.
