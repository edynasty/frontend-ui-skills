// View switching, data tables, menus, sheets, confirm dialogs, review queues, and command palette. Call these helpers directly; no edits required.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (name, cls = '') => `<i data-lucide="${name}" class="${cls}"></i>`;
const solid = (name, cls = '') => `<i data-solid="${name}" class="${cls}"></i>`;
const money = (n, digits = 2) => `${n < 0 ? '-$' : '$'}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const count = (n) => n.toLocaleString('en-US');

// Newly inserted <i data-lucide="name"> (outline) and <i data-solid="name"> (filled) elements are automatically replaced with SVGs.
const paintIcons = () => {
  if ($('i[data-lucide]')) lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
  for (const el of $$('i[data-solid]')) {
    const name = el.dataset.solid;
    if (!SOLID[name]) throw new Error(`Missing solid icon "${name}". Check available names in ui/solid.js.`);
    el.outerHTML = `<svg class="${el.className}" viewBox="0 0 256 256" width="24" height="24" fill="currentColor" aria-hidden="true">${SOLID[name]}</svg>`;
  }
};
addEventListener('DOMContentLoaded', () => { paintIcons(); new MutationObserver(paintIcons).observe(document.body, { childList: true, subtree: true }); });

// Toast notification. Example: toast('Shipped 3 orders', { undo: () => {} })
function toast(title, { description, undo, category = 'success' } = {}) {
  const el = $('#toaster').toast({ title, description, category, duration: undo ? 6000 : 3000, ...(undo && { action: { label: 'Undo' } }) });
  if (undo) $('footer button', el)?.addEventListener('click', undo);
}

// Links <a href="#orders"> inside .sidebar/.tabbar map to <section data-view id="orders">.
function views(onShow) {
  const all = $$('[data-view]'), links = $$(':is(.sidebar, .tabbar) a[href^="#"]');
  const show = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const on = all.find((v) => v.id === id) ?? all[0];
    for (const v of all) v.hidden = v !== on;
    for (const a of links) a.hash === `#${on.id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    for (const t of $$('[data-title]')) t.textContent = on.dataset.name;
    document.title = `${on.dataset.name} · ${document.title.split(' · ').at(-1)}`;
    const side = $('.sidebar');
    if (innerWidth < 768 && side?.getAttribute('aria-hidden') === 'false') side.close();
    scrollTo(0, 0);
    on.scrollTop = 0;
    onShow?.(on.id);
  };
  $('[data-menu]')?.addEventListener('click', () => $('.sidebar').toggle());
  addEventListener('hashchange', show);
  show();
}

// Inline sparkline beside a metric.
function spark(values, { w = 80, h = 28 } = {}) {
  if (!values?.length) return '';
  const list = values.length === 1 ? [values[0], values[0]] : values;
  const lo = Math.min(...list), k = (h - 4) / (Math.max(...list) - lo || 1);
  const pts = list.map((v, i) => `${((i * w) / (list.length - 1)).toFixed(1)},${(h - 2 - (v - lo) * k).toFixed(1)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" class="text-chart-1"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}

// Line, area, and bar charts. Example: trend('#sales', { data: [{ day: '12/01', now: 120, last: 98 }], label: 'day', series: { now: { label: 'Current' }, last: { label: 'Previous', dash: true } }, format: money })
function trend(target, { data, label, series, type = 'line', format = count, axis = format }) {
  const canvas = $(target), old = Chart.getChart(canvas);
  if (old) old.destroy();
  const read = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  return basecoat.chart(target, {
    type, labelKey: label, data,
    series: Object.fromEntries(Object.entries(series).map(([k, s], i) => [k, {
      label: s.label, color: s.color ?? (i ? 'var(--muted-foreground)' : 'var(--chart-1)'), ...(type === 'line' && !s.dash && !i && { surface: { from: 0.16, to: 0 } }),
      dataset: type === 'line' ? { fill: !s.dash && !i, tension: 0.3, pointRadius: 0, pointHoverRadius: 4, borderWidth: s.dash ? 1.5 : 2, borderDash: s.dash ? [4, 4] : [] } : { borderRadius: 4, maxBarThickness: 28 },
    }])),
    options: {
      maintainAspectRatio: false, animation: { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400 },
      interaction: { mode: 'index', intersect: false },
      plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label} ${format(c.parsed.y)}` } } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { maxTicksLimit: innerWidth < 640 ? 4 : 8, maxRotation: 0, color: read('--muted-foreground'), font: { size: 12 } } },
        y: { beginAtZero: true, border: { display: false }, grid: { color: read('--border') }, ticks: { maxTicksLimit: 5, padding: 8, color: read('--muted-foreground'), font: { size: 12 }, callback: (v) => axis(v) } },
      },
    },
  });
}

// Status text. Normal states use a subtle gray dot; tone: 'wait' (needs action) or 'bad' (error/overdue).
const status = (text, tone) => `<span class="inline-flex items-center gap-2 whitespace-nowrap ${tone === 'bad' ? 'text-destructive' : tone === 'wait' ? 'text-foreground' : 'text-muted-foreground'}"><span class="size-1.5 rounded-full ${tone === 'bad' ? 'bg-destructive' : tone === 'wait' ? 'bg-amber-500' : 'bg-muted-foreground/40'}"></span>${esc(text)}</span>`;

// Floating action menu anchored beside a trigger button. openMenu(button, [{ label, icon, run, danger }])
function openMenu(from, items) {
  $('#floating-menu')?.remove();
  const el = document.createElement('div');
  el.id = 'floating-menu';
  el.className = 'dropdown-menu';
  el.dataset.dropdownMenuInitialized = 'true';
  el.style.cssText = 'position:fixed;z-index:60';
  el.innerHTML = `<div data-popover aria-hidden="false" style="min-width:160px"><div role="menu">${items.map((m, i) => `${m.danger && i ? '<hr role="separator">' : ''}<button type="button" role="menuitem" class="w-full" data-i="${i}" ${m.danger ? 'data-variant="destructive"' : ''}>${m.icon ? icon(m.icon) : ''}${esc(m.label)}</button>`).join('')}</div></div>`;
  (from.closest('dialog') ?? document.body).append(el);
  const r = from.getBoundingClientRect(), box = $('[data-popover]', el).getBoundingClientRect();
  el.style.left = `${Math.max(8, r.right - box.width)}px`;
  el.style.top = `${r.bottom + box.height + 12 > innerHeight ? r.top - box.height - 8 : r.bottom}px`;
  const stop = new AbortController(), close = (back) => { stop.abort(); el.remove(); from.setAttribute('aria-expanded', 'false'); if (back) from.focus(); };
  const on = (type, fn) => addEventListener(type, fn, { capture: true, signal: stop.signal });
  from.setAttribute('aria-expanded', 'true');
  on('pointerdown', (e) => { if (!el.contains(e.target)) close(); });
  on('resize', () => close());
  on('keydown', (e) => {
    const all = $$('button', el), i = all.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    if (e.key === 'Tab') close();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); }
  });
  el.onpointermove = (e) => e.target.closest('button')?.focus({ preventScroll: true });
  el.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { close(true); items[+b.dataset.i].run(); } };
  $('button', el).focus();
}

// Guard all entry points, including keyboard activation. A failed request is not proof of rollback.
async function perform(scope, trigger, run) {
  if (scope.getAttribute('aria-busy') === 'true') return false;
  scope.setAttribute('aria-busy', 'true');
  const locked = $$('[data-act], [data-bulk-run], [data-search]', scope).filter(el => !el.disabled);
  for (const el of locked) el.disabled = true;
  // Keep the retry button in place: a second click must not land on the backdrop.
  const previousError = $('[data-action-error]', scope);
  if (previousError) previousError.style.visibility = 'hidden';
  try {
    return await run();
  } catch (error) {
    const feedback = document.createElement('p');
    feedback.setAttribute('role', 'alert');
    feedback.dataset.actionError = '';
    feedback.className = 'text-sm text-destructive';
    feedback.textContent = 'Action outcome unconfirmed. Verify the current status before retrying.';
    trigger.before(feedback);
    console.error(error);
    return false;
  } finally {
    previousError?.remove();
    scope.removeAttribute('aria-busy');
    for (const el of locked) el.disabled = false;
    if (trigger.isConnected && (document.activeElement === document.body || document.activeElement === scope)) trigger.focus({ preventScroll: true });
  }
}

// Right-hand slide-over sheet. openSheet({ title, note, body: 'html', actions: [{ label, primary, run }] }). Return false from run to keep it open.
function openSheet({ title, note = '', body, actions = [], wide = false }) {
  const box = document.createElement('dialog');
  box.className = 'sheet';
  box.dataset.side = 'right';
  box.setAttribute('aria-label', title);
  box.innerHTML = `<div class="${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} max-sm:w-full!"><header class="border-b"><h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ''}</header><section class="flex-1 overflow-y-auto px-4 py-2">${body}</section>${actions.length ? `<footer class="flex-row! justify-end border-t">${actions.map((a, i) => `<button type="button" class="btn max-sm:flex-1" data-act="${i}" ${a.primary ? '' : 'data-variant="outline"'}>${esc(a.label)}</button>`).join('')}</footer>` : ''}<button type="button" class="btn" data-variant="ghost" data-size="icon-sm" data-close aria-label="Close">${icon('x')}</button></div>`;
  document.body.append(box);
  box.onclick = async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) {
      if (e.target === box || e.target.closest('[data-close]')) box.close();
      return;
    }
    const result = await perform(box, b, () => actions[+b.dataset.act].run?.(box));
    if (result !== false && box.open) box.close();
  };
  box.onclose = () => setTimeout(() => box.remove(), 250);
  box.showModal();
  return box;
}

// Reserve for irreversible actions. Example: if (await confirmBox({ title: 'Delete this customer?', note: 'Its 3 contracts will also be deleted.', yes: 'Delete customer' })) { ... }
function confirmBox({ title, note, yes, danger = true }) {
  const box = document.createElement('dialog');
  box.className = 'alert-dialog';
  box.setAttribute('role', 'alertdialog');
  box.setAttribute('aria-label', title);
  box.innerHTML = `<div><header><h2>${esc(title)}</h2><p>${esc(note)}</p></header><footer><button type="button" class="btn" data-variant="outline" autofocus>Cancel</button><button type="button" class="btn" data-yes ${danger ? 'data-variant="destructive"' : ''}>${esc(yes)}</button></footer></div>`;
  document.body.append(box);
  box.showModal();
  return new Promise((done) => {
    let ok = false;
    box.onclick = (e) => { const b = e.target.closest('button'); if (b) { ok = b.hasAttribute('data-yes'); box.close(); } };
    box.onclose = () => { done(ok); setTimeout(() => box.remove(), 250); };
  });
}

// Prompt for a reason before proceeding. Returns null if cancelled.
function askReason({ title, note = '', options, yes }) {
  const box = document.createElement('dialog');
  box.className = 'alert-dialog';
  box.setAttribute('aria-label', title);
  box.innerHTML = `<form method="dialog"><header><h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ''}</header><fieldset class="grid gap-1 text-sm"><legend class="sr-only">Reason</legend>${options.map((o, i) => `<label class="flex min-h-9 max-md:min-h-11 items-center gap-2"><input type="radio" class="input" name="why" value="${esc(o)}" ${i ? '' : 'checked'}>${esc(o)}</label>`).join('')}</fieldset><div role="group" class="field"><label for="why-more">Additional notes (optional)</label><textarea class="textarea" id="why-more" rows="2"></textarea></div><footer><button type="button" class="btn" data-variant="outline" data-no>Cancel</button><button type="submit" class="btn">${esc(yes)}</button></footer></form>`;
  document.body.append(box);
  box.showModal();
  return new Promise((done) => {
    let why = null;
    $('form', box).onsubmit = () => { why = [$('[name=why]:checked', box).value, $('textarea', box).value.trim()].filter(Boolean).join(', '); };
    $('[data-no]', box).onclick = () => box.close();
    box.onclose = () => { done(why); setTimeout(() => box.remove(), 250); };
  });
}

// Inline document card for invoices, receipts, and contract line items.
const bill = ({ title, no, from, to, date, rows, total, warn }) => `<figure class="bill"><figcaption><b>${esc(title)}</b><span>${esc(no)}</span></figcaption><dl>${[['From', from], ['To', to], ['Date', date]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><table><tbody>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${money(v)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td>${money(total)}</td></tr></tfoot></table>${warn ? `<p>${icon('circle-alert')}${esc(warn)}</p>` : ''}</figure>`;

// Split review queue: list on the left, active item on the right; advances automatically with undo support.
// On mobile the list shows first and opening an item takes over the viewport.
// Returning { text, undo } marks the item complete; returning a falsy value keeps it open.
function queue(target, { rows, id = 'id', noun = 'items', open, search = [], line, detail, actions, done = 'All caught up' }) {
  const root = $(target), list = $('[data-list]', root), pane = $('[data-item]', root), find = $('[data-search]', root);
  let on = null;
  const left = () => { const q = find?.value.trim().toLowerCase() ?? ''; return rows.filter((r) => open(r) && (!q || search.some((k) => String(r[k]).toLowerCase().includes(q)))); };
  const label = (a, r) => (typeof a.label === 'function' ? a.label(r) : a.label);
  const draw = () => {
    const now = left();
    const cur = now.find((r) => String(r[id]) === on) ?? now[0];
    on = cur ? String(cur[id]) : null;
    if (!cur) root.removeAttribute('data-open');
    for (const c of $$('[data-count]', root)) c.textContent = `${now.length} ${noun}`;
    list.innerHTML = now.map((r) => { const l = line(r); return `<li><button type="button" data-row="${esc(r[id])}" ${r === cur ? 'aria-current="true"' : ''} tabindex="${r === cur ? 0 : -1}"><span class="flex justify-between gap-3"><b>${esc(l.title)}</b><span class="tabular-nums">${esc(l.side ?? '')}</span></span><small>${esc(l.note ?? '')}</small>${l.warn ? `<small class="text-destructive!">${esc(l.warn)}</small>` : ''}</button></li>`; }).join('');
    pane.innerHTML = cur
      ? `<div class="queue-body"><button type="button" class="btn md:hidden -ms-2 mb-2" data-variant="ghost" data-back>${icon('chevron-left')}Back to list</button>${detail(cur)}</div><footer><span class="me-auto text-sm text-muted-foreground tabular-nums max-md:hidden">Item ${now.indexOf(cur) + 1} of ${now.length}</span>${actions.map((a, i) => `<button type="button" class="btn max-md:flex-1" data-act="${i}" ${a.primary ? '' : 'data-variant="outline"'}>${esc(label(a, cur))}</button>`).join('')}</footer>`
      : `<section class="empty h-full"><header><figure>${icon(find?.value ? 'search-x' : 'check')}</figure><h3>${esc(find?.value ? `No results for "${find.value}"` : done)}</h3></header></section>`;
  };
  const pick = (v, focus) => { on = v; draw(); if (focus) { const b = $(`[data-row="${CSS.escape(v)}"]`, list); b.focus(); b.scrollIntoView({ block: 'nearest' }); } };
  root.addEventListener('click', async (e) => {
    if (root.getAttribute('aria-busy') === 'true') return;
    const row = e.target.closest('[data-row]'), act = e.target.closest('[data-act]');
    if (row) { pick(row.dataset.row, true); root.setAttribute('data-open', ''); $('.queue-body', pane).scrollTop = 0; }
    if (e.target.closest('[data-back]')) { root.removeAttribute('data-open'); $('[aria-current]', list)?.focus(); }
    if (!act) return;
    const now = left(), at = now.findIndex((r) => String(r[id]) === on), r = now[at];
    if (!r) return draw();
    const end = await perform(root, act, () => actions[+act.dataset.act].run(r));
    if (!end) return;
    const rest = left();
    const nextRow = rest[at] ?? rest.at(-1);
    on = nextRow ? String(nextRow[id]) : null;
    draw();
    const nextFocus = root.hasAttribute('data-open') && innerWidth < 768 ? $('[data-act]', pane) : $('[aria-current]', list);
    (nextFocus ?? find)?.focus({ preventScroll: true });
    toast(end.text, { undo: end.undo && (() => { end.undo(); on = String(r[id]); draw(); $('[aria-current]', list)?.focus(); }) });
  });
  list.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || root.getAttribute('aria-busy') === 'true') return;
    e.preventDefault();
    const now = left(), next = now[now.findIndex((r) => String(r[id]) === on) + step];
    if (next) pick(String(next[id]), true);
  });
  find?.addEventListener('input', draw);
  draw();
  return { refresh: draw, left };
}

// Data table with tabs, search, filters, sorting, multi-select, pagination, row menus, and empty states.
// phone: false hides a column on mobile; wide truncates long text.
function dataTable(target, { rows, columns, id = 'id', tabs, search = [], size = 10, sort = null, onOpen, menu, bulk, noun = 'items' }) {
  const root = $(target), s = { tab: tabs?.[0].key, q: '', where: {}, sort, page: 0, picked: new Set() };
  const grid = $('[data-grid]', root), tabBox = $('[data-tabs]', root), foot = $('[data-pager]', root), bar = $('[data-bulk]', root);
  const inTab = (t) => (t?.test ? rows.filter(t.test) : rows);
  const byId = (v) => rows.find((r) => String(r[id]) === v);
  const found = () => {
    const q = s.q.trim().toLowerCase();
    const list = inTab(tabs?.find((t) => t.key === s.tab)).filter((r) => (!q || search.some((k) => String(r[k]).toLowerCase().includes(q))) && Object.entries(s.where).every(([k, v]) => !v || String(r[k]) === v));
    if (!s.sort) return list;
    const { key, down } = s.sort;
    return [...list].sort((a, b) => (typeof a[key] === 'number' ? a[key] - b[key] : String(a[key]).localeCompare(String(b[key]), 'en')) * (down ? -1 : 1));
  };
  const cls = (c) => `${c.num ? 'text-right tabular-nums' : ''} ${c.phone === false ? 'max-md:hidden' : ''} ${c.wide ? 'max-w-80 truncate' : ''}`;
  const draw = () => {
    const list = found(), pages = Math.max(1, Math.ceil(list.length / size));
    if (s.picked.size) {
      const valid = new Set(list.map(r => String(r[id])));
      for (const key of s.picked) if (!valid.has(key)) s.picked.delete(key);
    }
    s.page = Math.min(s.page, pages - 1);
    const now = list.slice(s.page * size, (s.page + 1) * size), some = now.filter((r) => s.picked.has(String(r[id]))).length;
    if (tabBox) tabBox.innerHTML = tabs.map((t) => `<button type="button" role="tab" data-tab="${t.key}" aria-selected="${t.key === s.tab}" tabindex="${t.key === s.tab ? 0 : -1}">${esc(t.label)}<span class="tabular-nums font-normal">${inTab(t).length}</span></button>`).join('');
    grid.innerHTML = now.length ? `<table class="table"><thead class="bg-muted/50"><tr>
      ${bulk ? `<th class="w-10 max-md:hidden"><label class="-m-2 grid size-9 place-items-center"><input type="checkbox" class="input" data-all aria-label="Select this page" ${some === now.length ? 'checked' : ''}></label></th>` : ''}
      ${columns.map((c) => `<th class="${cls(c)}" ${s.sort?.key === c.key ? `aria-sort="${s.sort.down ? 'descending' : 'ascending'}"` : ''}>${c.sort ? `<button type="button" class="inline-flex h-7 max-md:h-10 items-center gap-1 rounded-sm outline-ring hover:text-foreground" data-sort="${c.key}">${esc(c.label)}${icon(s.sort?.key === c.key ? (s.sort.down ? 'arrow-down' : 'arrow-up') : 'chevrons-up-down', 'size-3.5 opacity-60')}</button>` : esc(c.label)}</th>`).join('')}
      ${menu ? '<th class="w-10"><span class="sr-only">Actions</span></th>' : ''}</tr></thead>
      <tbody>${now.map((r) => { const on = s.picked.has(String(r[id])); return `<tr data-id="${esc(r[id])}" class="${onOpen ? 'cursor-pointer' : ''}" ${on ? 'data-state="selected"' : ''}>
        ${bulk ? `<td class="max-md:hidden"><label class="-m-2 grid size-9 place-items-center"><input type="checkbox" class="input" data-pick aria-label="Select ${esc(r[id])}" ${on ? 'checked' : ''}></label></td>` : ''}
        ${columns.map((c, i) => { const v = c.show ? c.show(r) : esc(r[c.key] ?? 'None'); return `<td class="${cls(c)}">${!i && onOpen ? `<button type="button" class="font-medium min-h-6 rounded-sm outline-ring hover:underline underline-offset-4 text-left max-md:min-h-10" data-open>${v}</button>` : v}</td>`; }).join('')}
        ${menu ? `<td class="text-right"><button type="button" class="btn text-muted-foreground" data-variant="ghost" data-size="icon-sm" data-more aria-label="Actions for ${esc(r[id])}" aria-haspopup="menu">${icon('ellipsis')}</button></td>` : ''}</tr>`; }).join('')}</tbody></table>`
      : !rows.length ? `<section class="empty min-h-80"><header><figure>${icon('inbox')}</figure><h3>No records yet</h3></header></section>`
      : `<section class="empty min-h-80"><header><figure>${icon('search-x')}</figure><h3>No matching ${s.q ? `"${esc(s.q)}"` : 'items'}</h3><p>Try a different keyword or clear the filters.</p></header><footer><button type="button" class="btn" data-variant="outline" data-clear>Clear filters</button></footer></section>`;
    if (bar) {
      bar.hidden = !s.picked.size;
      if (s.picked.size) bar.innerHTML = `<span class="px-2 text-sm tabular-nums whitespace-nowrap">${s.picked.size} ${noun} selected</span>${bulk.map((b, i) => `<button type="button" class="btn" ${i ? 'data-variant="outline"' : ''} data-size="sm" data-bulk-run="${i}">${esc(b.label)}</button>`).join('')}<button type="button" class="btn" data-variant="ghost" data-size="icon-sm" data-none aria-label="Clear selection">${icon('x')}</button>`;
    }
    if (foot) foot.innerHTML = `<p class="text-sm text-muted-foreground tabular-nums">${list.length ? `Showing ${s.page * size + 1}–${s.page * size + now.length} of ${list.length} ${noun}` : `0 ${noun}`}</p><div class="flex items-center gap-2"><button type="button" class="btn" data-variant="outline" data-size="icon-sm" data-go="-1" aria-label="Previous page" ${s.page ? '' : 'disabled'}>${icon('chevron-left')}</button><span class="min-w-12 text-center text-sm tabular-nums">${s.page + 1} / ${pages}</span><button type="button" class="btn" data-variant="outline" data-size="icon-sm" data-go="1" aria-label="Next page" ${s.page < pages - 1 ? '' : 'disabled'}>${icon('chevron-right')}</button></div>`;
  };
  root.addEventListener('click', async (e) => {
    const t = e.target, hit = (k) => t.closest(`[data-${k}]`), row = t.closest('tr[data-id]');
    if (hit('tab')) { s.tab = hit('tab').dataset.tab; s.page = 0; s.picked.clear(); draw(); $(`[data-tab="${s.tab}"]`, root).focus(); }
    else if (hit('sort')) { const k = hit('sort').dataset.sort; s.sort = { key: k, down: s.sort?.key === k ? !s.sort.down : true }; draw(); $(`[data-sort="${k}"]`, root).focus(); }
    else if (hit('go')) { s.page += +hit('go').dataset.go; draw(); }
    else if (hit('none')) { s.picked.clear(); draw(); }
    else if (hit('clear')) { s.picked.clear(); s.q = ''; s.page = 0; s.where = {}; s.tab = tabs?.[0].key; for (const i of $$('[data-search], [data-filter]', root)) i.value = ''; draw(); }
    else if (hit('bulk-run')) {
      const button = hit('bulk-run'), action = bulk[+button.dataset.bulkRun];
      const picked = rows.filter(r => s.picked.has(String(r[id])));
      if (!picked.length) return;
      const result = await perform(root, button, () => action.run(picked));
      if (result !== false) { s.picked.clear(); draw(); }
    }
    else if (t.closest('label') && !t.matches('input')) return;
    else if (hit('all')) { const on = hit('all').checked; for (const r of $$('tr[data-id]', grid)) on ? s.picked.add(r.dataset.id) : s.picked.delete(r.dataset.id); draw(); $('[data-all]', root).focus(); }
    else if (hit('pick')) { const k = row.dataset.id; t.checked ? s.picked.add(k) : s.picked.delete(k); draw(); $(`tr[data-id="${CSS.escape(k)}"] [data-pick]`, root).focus(); }
    else if (hit('more')) openMenu(hit('more'), menu(byId(row.dataset.id)).map((m) => ({ ...m, run: () => { m.run(); draw(); } })));
    else if (row && onOpen) onOpen(byId(row.dataset.id));
  });
  root.addEventListener('keydown', (e) => {
    const t = e.target.closest('[data-tab]'), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (t && step) $$('[data-tab]', root).at((tabs.findIndex((x) => x.key === t.dataset.tab) + step) % tabs.length).click();
  });
  root.addEventListener('input', (e) => { if (e.target.matches('[data-search]')) { s.picked.clear(); s.q = e.target.value; s.page = 0; draw(); } });
  root.addEventListener('change', (e) => { if (e.target.matches('[data-filter]')) { s.picked.clear(); s.where[e.target.dataset.filter] = e.target.value; s.page = 0; draw(); } });
  draw();
  return { refresh: draw, state: s, found };
}

// Command palette (Cmd/Ctrl+K). Lists every sidebar page by default; pass extra: [{ label, icon, group, run }].
function command(extra = []) {
  const pages = $$('.sidebar a[href^="#"]').map((a) => ({ label: $('span', a).textContent, icon: a.dataset.icon ?? 'corner-down-right', group: 'Pages', run: () => { location.hash = a.hash; } }));
  const all = [...pages, ...extra.map((x) => ({ group: 'Actions', ...x }))];
  const box = document.createElement('dialog');
  box.className = 'command-dialog';
  box.setAttribute('aria-label', 'Search and jump');
  box.innerHTML = `<div class="command"><header>${icon('search')}<input type="text" id="command-input" role="combobox" aria-label="Search" aria-expanded="true" aria-controls="command-list" aria-autocomplete="list" autocomplete="off" placeholder="Search pages or actions"></header>
    <div role="listbox" id="command-list" aria-label="Results" data-empty="No results">${[...new Set(all.map((c) => c.group))].map((g, n) => `<div role="group" aria-labelledby="command-g${n}"><span data-group-label aria-hidden="true" id="command-g${n}">${esc(g)}</span>${all.map((c, i) => (c.group === g ? `<div role="option" data-i="${i}" data-filter="${esc(c.label)}">${icon(c.icon ?? 'arrow-right')}<span>${esc(c.label)}</span></div>` : '')).join('')}</div>`).join('')}</div></div>`;
  document.body.append(box);
  const open = () => { box.showModal(); $('input', box).select(); };
  box.addEventListener('click', (e) => { const o = e.target.closest('[data-i]'); if (o) { box.close(); all[+o.dataset.i].run(); } else if (e.target === box) box.close(); });
  addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!box.open) open(); } });
  for (const b of $$('[data-command]')) b.addEventListener('click', open);
}
