---
name: frontend-performance
description: Diagnose and optimize slow web initial load, input lag, scrolling jank, redundant renders, or layout shifts using traces, field metrics, or source code to decide what to change and how to measure gains. Use ui-design for styling/layout and ui-verification for browser re-testing and reports; do not use for pure backend tuning.
metadata:
  version: "1.0.0"
---

# Frontend Performance

Read `ui-design` first for UI tasks. This skill selects metrics, attributes bottlenecks, and implements targeted fixes; delegate live browser sampling or verification reports to `ui-verification` and reuse existing evidence instead of launching another full-site audit.

## Scope "Slow" to One User Action

Record the entry point, data volume, trigger action, and the outcome the user is waiting for. Separate "keypress to input echo" from "keypress to usable accurate results"; showing a spinner earlier does not make the latter faster. Use the user's reported slow case and project budgets; without measurements, state testable hypotheses and the exact observation that would falsify them.

| Symptom | Inspect first | Targeted fix |
|---|---|---|
| Slow initial content | Find the real LCP element and split TTFB, resource discovery, transfer, and render delay | Preload or stop lazy-loading late-discovered hero media; serve right-sized images; if downloaded early but blank, inspect render-blocking scripts and gating conditions. When TTFB dominates, report server or network evidence first |
| Click or typing lag | Split interaction into input delay, event handling, and presentation delay; correlate with main-thread tasks and component commits | Split non-urgent work blocking input; narrow dependencies or reuse indexes instead of recomputing per keystroke; debounce only when request volume is excessive, keeping input responsive and guarding against stale responses |
| Long-list scroll jank | Inspect frame intervals, scripting, layout, and paint; separate layout thrashing from DOM node count | Batch DOM reads and writes when interleaved; consider virtualization only when mount count dominates, verifying row height, focus, selection, and scroll anchoring |
| Content jumping on load | Trace shifted nodes in layout-shift records back to the element that changed size | Reserve explicit dimensions for async media or injected slots; distinguish visible jumps from shifts counted in CLS |

## Prove the Gain

Change one high-share, evidence-backed segment at a time, stating what work it removes and what cost it shifts. Hold build mode, device, dataset, and action path constant, keeping cold and warm caches separate. Re-measure the same metric and report sample count, median, and spread. If the difference falls within noise, say the gain is unconfirmed. Verify correctness and shifted costs such as initial index build time and resident memory.

Compare field data at p75 across matching page, device, and time windows; a single click-to-next-frame trace is not field INP, and INP does not measure scroll smoothness. When you have only read source code, deliver **evidence -> hypothesis -> smallest change -> re-measurement step** without inventing speedup numbers.
