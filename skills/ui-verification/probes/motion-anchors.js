// Evaluate in the page. Call stop() once on the returned handle, then dispose it.
(selectors) => {
  const frames = [];
  const start = performance.now();
  let request;
  let capped = false;

  const vis = { checkOpacity: true, opacityProperty: true, checkVisibilityCSS: true, visibilityProperty: true };
  function bounds(selector) {
    const matches = document.querySelectorAll(selector);
    if (matches.length !== 1) return null;
    const el = matches[0];
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height || !el.checkVisibility(vis)) return null;
    return [rect.x, rect.y, rect.width, rect.height];
  }

  function sample() {
    frames.push({ ms: performance.now() - start, boxes: selectors.map(bounds) });
  }

  function tick() {
    sample();
    if (frames.length >= 600) capped = true;
    else request = requestAnimationFrame(tick);
  }

  tick();
  return {
    stop() {
      cancelAnimationFrame(request);
      if (!capped) sample();
      return { selectors, frames, capped };
    }
  };
}
