// Runs in the inspected page. Scope a modal to its contents, not the inert page behind it.
export function scrollPlan() {
  const doc = document.scrollingElement;
  const modal = [...document.querySelectorAll('dialog:modal')].at(-1);
  const active = modal ?? document.body;
  const boxes = [...active.querySelectorAll('*')].filter(el => el !== doc && el.clientHeight > 0 && el.clientWidth > 0 &&
    el.scrollHeight > el.clientHeight + 1 && /^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY) &&
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  boxes.unshift(modal ?? doc);
  const plan = boxes.map((el, index) => ({ el, start: el.scrollTop, target: el === doc ? 'document' : `${el.localName}${el.id ? '#' + el.id : ''}[${index}]` }));
  const instant = (el, top) => el.scrollTo({ top, behavior: 'instant' });
  const reset = () => { for (const { el, start } of plan) instant(el, start); };
  window.__uiLookScroll = (index, y) => {
    if (index < 0) { reset(); delete window.__uiLookScroll; return; }
    const { el } = plan[index];
    if (!el.isConnected || !el.clientHeight) return { issue: 'Scroll container was removed or collapsed' };
    if (y === 0) {
      reset();
      if (el !== doc) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
    if (y != null) instant(el, y);
    let height = innerHeight;
    if (el !== doc) {
      const r = el.getBoundingClientRect();
      const x = Math.min(innerWidth, r.right), left = Math.max(0, r.left);
      const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
      if (x <= left || bottom <= top || !el.contains(document.elementFromPoint((x + left) / 2, (top + bottom) / 2))) return { issue: 'Scroll container is not visible or is occluded' };
      if (bottom - top + 1 < el.clientHeight) return { issue: 'Scroll container is taller than the viewport and needs manual review' };
      height = el.clientHeight;
    }
    return { pos: el.scrollTop, last: Math.max(0, el.scrollHeight - el.clientHeight), step: Math.max(1, Math.floor(height * 0.85)) };
  };
  return plan.map(({ target }) => target);
}

// Re-measure after scrolling to catch lazy content. A limit or stalled scroll is not a pass.
export async function scanScrollers(run, capture, limit) {
  const targets = await run(`(${scrollPlan})()`);
  const coverage = [];
  const move = (i, pos) => run(`window.__uiLookScroll(${i},${pos})`);
  let total = 0;
  try {
    for (const [i, target] of targets.entries()) {
      const stats = { target, frames: 0, complete: false };
      coverage.push(stats);
      let y = 0, prev = -1;
      while (total < limit) {
        const result = await move(i, y);
        if (result.issue) { stats.reason = result.issue; break; }
        if (result.pos <= prev || result.pos > y + 1) { stats.reason = 'Scrolling stalled or jumped past the target position'; break; }
        await capture(++total);
        stats.frames++;
        const now = await move(i, null);
        if (now.issue || Math.abs(now.pos - result.pos) > 1) { stats.reason = now.issue ?? 'Scroll position shifted unexpectedly'; break; }
        if (now.pos >= now.last - 1) { stats.complete = true; break; }
        prev = now.pos;
        y = Math.min(now.last, now.pos + now.step);
      }
      if (!stats.complete && !stats.reason) stats.reason = `Reached frame limit (${limit})`;
    }
  } finally {
    await move(-1, null);
  }
  return coverage;
}
