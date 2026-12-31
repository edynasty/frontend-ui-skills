# Chrome DevTools Quick Probe

Single-shot `evaluate_script` probe for the `chrome-devtools` MCP server. Run it on each target route at `1440×900` and `375×812` across both `light` and `dark` themes.

## Usage

1. Navigate to the route and resize via `resize_page`.
2. Switch theme via the app toggle and confirm `document.documentElement.dataset.theme` changed.
3. Pass the function below to `evaluate_script`.

```js
() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isTouch = window.matchMedia('(pointer: coarse)').matches || vw < 600;
  const minTarget = isTouch ? 44 : 24;
  const doc = document.documentElement;
  const overflowX = Math.max(0, doc.scrollWidth - vw);

  const vis = { checkOpacity: true, opacityProperty: true, checkVisibilityCSS: true, visibilityProperty: true };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    if (el.checkVisibility) return el.checkVisibility(vis);
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0;
  };

  const label = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
      : '';
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}`;
  };

  const overflowingElements = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1) {
      overflowingElements.push({ el: label(el), right: Math.round(r.right), vw });
      if (overflowingElements.length >= 12) break;
    }
  }

  const undersizedTargets = [];
  const interactive = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"]';
  for (const el of document.querySelectorAll(interactive)) {
    if (!visible(el) || el.disabled) continue;
    const cs = getComputedStyle(el);
    if (el.tagName === 'A' && cs.display === 'inline') continue;
    const r = el.getBoundingClientRect();
    const hit = (el.closest('label, .input-group, .vxe-button, .vxe-checkbox, .vxe-radio') ?? el.labels?.[0])?.getBoundingClientRect() ?? r;
    const w = Math.max(r.width, hit.width);
    const h = Math.max(r.height, hit.height);
    if (w < minTarget - 0.5 || h < minTarget - 0.5) {
      // Account for ::before / ::after pseudo-elements or padded wrappers expanding the effective hit area.
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = minTarget / 2 - 0.5;
      const inView = cx >= 0 && cy >= 0 && cx < vw && cy < vh;
      const expanded = inView && [-d, 0, d].every((dx) => [-d, 0, d].every((dy) => {
        const top = document.elementFromPoint(cx + dx, cy + dy);
        return top && (top === el || el.contains(top) || top.contains(el));
      }));
      if (expanded) continue;
      undersizedTargets.push({
        el: label(el),
        text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 24),
        w: Math.round(w),
        h: Math.round(h),
        min: minTarget,
      });
      if (undersizedTargets.length >= 20) break;
    }
  }

  const cjkRe = /[\u4e00-\u9fff]/;
  const cjkNegativeTracking = [];
  for (const el of document.querySelectorAll('h1, h2, h3, h4, p, span, strong, label, button, th, td')) {
    if (!visible(el)) continue;
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    if (!text || !cjkRe.test(text)) continue;
    const ls = parseFloat(getComputedStyle(el).letterSpacing);
    if (!Number.isNaN(ls) && ls < -0.01) {
      cjkNegativeTracking.push({ el: label(el), text: text.slice(0, 20), letterSpacing: `${ls}px` });
      if (cjkNegativeTracking.length >= 15) break;
    }
  }

  // Supports English and CJK table headers/units.
  const numRe = /^[-+¥$€£]?[\d,]+(?:\.\d+)?[%元万天小时分项单笔条]*$/;
  const formattedMetricRe = /(?:^[-+¥$€£]|,|\.|[%元万天小时分项单笔条]$)/;
  const skipHeaderRe = /index|no\.?|code|id|year|month|week|version|status|action|序号|编号|代码|年份|年度|月份|月|周次|周|版本|状态|操作/i;
  const metricHeaderRe = /amount|revenue|value|hours|days|count|qty|ratio|rate|score|total|price|金额|产值|工时|工日|数量|占比|达成|得分|评分|合计|总计|单价/i;
  const headerOf = (cell) => {
    const colId = cell.getAttribute('colid');
    const table = cell.closest('table, .vxe-table');
    if (colId && table) {
      const th = table.querySelector(`th[colid="${colId}"], .vxe-header--column[colid="${colId}"]`);
      if (th) return (th.innerText || '').trim();
    }
    const row = cell.parentElement;
    if (!row) return '';
    const idx = [...row.children].indexOf(cell);
    const th = table?.querySelectorAll('thead tr:last-child th')[idx];
    return th ? (th.innerText || '').trim() : '';
  };
  const unalignedNumericCells = [];
  for (const td of document.querySelectorAll('td, .vxe-body--column')) {
    if (!visible(td)) continue;
    const text = (td.innerText || '').trim();
    if (!text || !numRe.test(text) || text.length > 20) continue;
    const header = headerOf(td);
    if (skipHeaderRe.test(header)) continue;
    if (!formattedMetricRe.test(text) && !metricHeaderRe.test(header)) continue;
    const cs = getComputedStyle(td);
    const hasTabular = cs.fontVariantNumeric.includes('tabular-nums');
    const isRight = cs.textAlign === 'right' || cs.textAlign === 'end';
    if (!hasTabular || !isRight) {
      unalignedNumericCells.push({ header, text, textAlign: cs.textAlign, fontVariantNumeric: cs.fontVariantNumeric });
      if (unalignedNumericCells.length >= 15) break;
    }
  }

  const zeroHeightContainers = [];
  for (const el of document.querySelectorAll('main, .content, .vxe-table, .el-table, .report-plot, [data-chart]')) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (cs.display !== 'none' && cs.visibility !== 'hidden' && (r.height === 0 || r.width === 0)) {
      zeroHeightContainers.push({ el: label(el), w: Math.round(r.width), h: Math.round(r.height) });
    }
  }

  return {
    viewport: { vw, vh, isTouch, minTarget },
    theme: doc.getAttribute('data-theme') || 'unset',
    density: doc.getAttribute('data-density') || 'default',
    overflowX: Math.round(overflowX),
    overflowingElements,
    undersizedTargets,
    cjkNegativeTracking,
    unalignedNumericCells,
    zeroHeightContainers,
  };
}
```

## Interpreting Output

- `overflowX > 0` or non-empty `overflowingElements`: fix container `min-width: 0` / wrapping / responsive breakpoint.
- `undersizedTargets`: expand padding or hit area to `>= 24px` (desktop) or `>= 44px` (touch / `< 600px`).
- `cjkNegativeTracking`: set `letter-spacing: 0` on Chinese headings and text.
- `unalignedNumericCells`: apply `text-align: right` and `font-variant-numeric: tabular-nums`.
- `zeroHeightContainers`: trace parent flex chain for missing `flex: 1 1 0; min-height: 0`.
