---
name: ui-design
description: Start here for web and native UI design, interaction, layout, color and motion. Create or redesign pages, edit components, polish generic or template-like UI (去 AI 味、提升质感), translate visual references into a direction, explore alternatives or audit a screen. Not for isolated spec lookups, test runs or backend work.
metadata:
  version: "6.2.0"
---

# UI Design: Scope the Task Before Choosing the Form

Start from what the user is actually trying to accomplish, the target context, and any existing interface. **Solve local problems locally.** User intent and explicit project constraints override defaults here; in existing products, reuse their components, tokens, themes, and navigation instead of introducing a second UI kit. Decide routine visual details from evidence; ask only when ambiguity changes business semantics, data safety, or delivery scope.

## Choose a Mode

An explicitly requested mode takes precedence. Otherwise decide first whether this is audit-only, then what must be preserved and how deep changes may go. Modes guide decisions rather than requiring ceremonial output or new documents.

| Mode | When to use | Actions and boundaries |
|---|---|---|
| **Preserve** | Fixing one button, adding a field, tuning a single transition, or repairing an interaction | Locate sibling components and direct call sites; leave surrounding regions, copy, and business behavior untouched. No starter generation needed |
| **Polish** | Existing screen feels crowded, hierarchy is unclear, or beautification is requested without changing workflows | Identify the two or three relationships hurting comprehension. Improve grouping, alignment, weight and feedback. Compare the same state before and after. |
| **Redesign** | Explicit request to redo or reorder a workflow | Inventory roles, entry points, data, permissions, submission consequences, back navigation, and error recovery first. Information and controls may be rearranged, but preserve every business constraint and verify critical paths end to end |
| **Create** | New feature, new product, or standalone prototype | Define the user's first step and completion signal; derive structure and material from content and frequency of use. New screens inside an existing product still follow its design system |
| **Explore** | Open-ended direction, uncertain style, or explicit request to compare | Internally contrast two genuinely different information structures, graphics, or interaction paths, choose one based on task and brand, and decide autonomously. Output only the proposal if code wasn't requested; transition to Create or Redesign when building |
| **Audit** | Review, inspect, or find issues only | Read-only by default. Cite evidence, impact, and recommendations, separating source inference from runtime measurement. When fixes are requested, pick an execution mode above |

**Scope check for Preserve and Polish:** separate what may change visually from what must keep working. Treat the user's description of existing behavior as fact, not an invitation to reconsider it. Keep the same actions, visibility conditions, labels, handlers, permissions and outcomes unless a specific change was requested. Unknown implementation details can stay unknown: move or restyle the existing control, don't design a new business rule for it. Drop any suggestion that fails this check, even as an optional alternative.

## Gather Evidence First

- Identify the renderer before choosing a look or a test. “macOS style” can mean a website; a desktop window can contain both native controls and a WebView. Follow the actual target on each side of that boundary.
- Existing UI: inspect the current page and at least one sibling example, locating the layer that actually governs style or behavior. Determine whether the issue is wrong information, hard task completion, unclear state, or visual disorder. Do not rewrite unrelated code.
- For a new screen, redesign or vague polish request, decide **who needs to see what first, what they do next, and what can recede**. Translate “premium” or “less AI” into a concrete change to hierarchy, content or behavior, not a palette swap. For a local fix keep the existing direction.
- Cross-check numbers, units, line items, and totals against real sources. Label any placeholder prototype data clearly; never present fabricated reviews, customers, business metrics, or toast-only mock actions as real delivery.

## Decide the Direction Before Styling

For open briefs, reference-led work and generic-looking screens, use [direction and subtraction](references/direction.md). Keep this brief internal unless options or a rationale were requested:

1. **Structure:** choose the reading or action order for the real content. For Explore, contrast structures, not skins. Keep one recognizable cue from the subject or task; it can be as quiet as an aligned comparison column.
2. **References:** extract a specific relationship from each useful reference, what to leave behind and why. Resolve conflicts in favor of the task and project. Reuse the nearest working control and its tokens before considering a new dependency.
3. **Edit down:** remove redundant claims, then unnecessary containers, then competing emphasis. Do not hide scope, risk, state, focus or recovery. Check the first impression at thumbnail size and the actual task at full size, wide and narrow. If the wrong thing leads, fix order and grouping before adding effects.

### Choose color for the task, not the template

Preserve an existing product's tokens and explicit user or brand choices. When a new palette is open, compare **two plausible directions** against the same content before choosing. Use the subject, viewing conditions, information density and the job of color (navigation, categories, emphasis, status). Reject a direction if it competes with the primary action, imagery, or error states. A starter default, a previous project's palette, and list order are not evidence. Do not randomize to create variety.

Use [color families and trade-offs](references/color.md) or `node "$UI/scripts/color.mjs" --palettes --json` to shortlist. Add a quoted `'#rrggbb'` to hold the brand seed constant. Pick the best fit yourself and pass `--palette=<id>` explicitly, or use a bespoke seed and controls if neither fits. Keep this comparison internal unless alternatives or rationale are requested.

## Route on Demand Without Recursive Loading

Read only the entries relevant to the current decision. This skill governs scope and overall direction; specialist skills handle their own domains. Project-specific conventions and measured evidence override generic advice.

| Need | Use |
|---|---|
| Native macOS (SwiftUI/AppKit), including Liquid Glass, split panes, unified toolbars, scroll stability, and hover actions | `macos-design-guidelines` (rules 2.7, 3.1, 6.1, 6.4, 9.7) for layout, toolbars, scrolling, and materials; `ui-verification/probes/macos-layout.md` for native evidence. Skip HTML starters, CSS glass and browser probes for the native layer. |
| Multi-step flows, async saves, bulk selection, duplicate submits, out-of-order responses, streaming/agent approvals, undo, and focus | `interaction-design`; define state and recovery before motion |
| Cross-page tokens, themes, and component contracts | `design-system`; defer to any project-specific design language or shell contract |
| Metric definitions, charts, and data-dense dashboards | `data-visualization`; use `ui-ux-pro-max` `--domain` / `--stack` only for targeted font or framework lookups, never its generated design system |
| Breakpoints, hit targets, type scale, or platform metrics | `design-foundations` (its breakpoint and window-class section for responsive rules); use `desktop-principles` for shortcuts, context menus, and multi-window UX |
| Motion design, precision controls, gestures, recorded curves or a seekable product demo | `ui-animation`; distinguish live input from a scripted preview. For web movement, use `ui-verification`’s motion replay probe, not a still screenshot. |
| Jank, initial load, rendering, or memory issues | `frontend-performance` for attribution; `ui-verification` for real browser measurement |
| State and error copy | [UI microcopy](references/microcopy.md) |
| Showcase creative direction or user-named audit workflows | `frontend-design` for standalone showcase direction; call `impeccable` or its reports only when explicitly named, without forcing its project files |
| Browser or WebView measurements, accessibility, and before/after diffs | `ui-verification` targeted browser probes, focus traversal, axe, and visual review; mark uncovered scenarios `unknown` |

## Separate Three Kinds of Judgment

1. **Shipping baseline**: Actions complete and data does not mislead; loading, empty, error, and unauthorized states are distinguishable; failed saves preserve input; keyboard reachability, visible focus, accessible names, required contrast, and reduced motion work; content is never clipped or overlapped and primary actions stay reachable on target devices. Confirmed defects must be fixed or explicitly reported—never trade verification for aesthetics.
2. **Product conventions**: Existing components, density, brand color, icons, radii, spacing, themes, and platform habits. Confirm scope and source first. When no convention exists, default effective Web hit targets to 44×44 CSS px on touch and 24×24 on fine pointers, checking inline prose link exceptions by context. 44 is this guide's touch target, not a blanket threshold for every WCAG AA criterion.
3. **Aesthetic preference**: Usually group with space and alignment and emphasize the current primary action; keep peer controls in the same row harmonious. Heading scale, filled button count, cards, gradients, chips, color pairings, and motion serve the task. Peer tasks may share peer entry points, and brand colors do not change merely because they resemble a framework default. Do not block shipping over style preferences that cause no real issue or convention violation.

## Pick a Web Starter Only When Needed

Choose a starter only for a new standalone prototype or reference implementation—never generate directly into an existing product directory. `$UI` below refers to the installed directory of this skill. Use a separate empty directory for each distinct concept.

| Content | Starter and reference |
|---|---|
| Admin, approvals, lists, settings; phone apps; other tools | `--from=admin`, `phone`, `blank` — see [app and components](references/app.md) |
| Product launches, marketing sites, features, brands, and essays | `--from=landing`, or inspect matching images in `specimens/` before picking `web/06`, `east/01`, etc. — see [showcase pages](references/showcase.md) |
| Photo-led glass showcase pages, or explicitly requested glass web apps | `--from=glass` or `--look=frosted-glass` / `liquid-glass` — read [web materials and fallbacks](references/glass.md) |

```bash
node "$UI/scripts/start.mjs"                                    # list starters and all twelve looks
node "$UI/scripts/color.mjs" --palettes '#0f6c86' --json        # Compare treatments of one brand color
node "$UI/scripts/start.mjs" work/index.html --from=admin --palette=ocean --accent=#0f6c86 --offline
node "$UI/scripts/start.mjs" reading/index.html --from=blank --palette=morandi --offline
node "$UI/scripts/start.mjs" mobile/index.html --from=phone --look=apple --accent=#0f6c86
node "$UI/scripts/start.mjs" scene/index.html --from=phone --look=liquid-glass --wallpaper=mist
```

- [Palette Lab](examples/palette-lab.html) previews eight families offline. Use **固定种子色** to compare without replacing your seed. `--palette` sets colors, `--look` sets the component treatment; glass looks and showcase pages keep their own palettes.
- Preflight HTML, `ui/`, and `img/` targets before generating. Existing files are never overwritten by default; use `--force` only when overwriting every target is approved. Never pass off demo actions as real APIs. Replace data, navigation, graphics, and copy, and remove unused modules. Production projects use their own build chain.
- Use system fonts or locally licensed WOFF2 files for internal content. Starters strip external font links by default; never send internal copy, names, or character sets to external services. `--offline` also blocks remote traditional-color fetches from `zhongguose.com` (cached or `UI_CHINESE_COLORS_PATH` lookups still work and print attribution). Check [sources and licenses](references/sources.md) and [color](references/color.md) before using external photos or traditional colors; for unlicensed commercial work, use brand or built-in colors.

## Verification and Delivery

Walk the real primary path first, then recheck keyboard, focus, empty and error states, loading, undo, back navigation, and rapid clicks based on change risk. Inspect matched captures with the same data, viewport, theme and state. For visual work name the intended focal order, what actually drew attention and any unintended difference. Check small screens, long text and supported themes. A screenshot cannot prove flow completion. Read-only analysis tasks must not perform unapproved writes.

For native Mac changes, compare the default and smallest supported **content and pane widths in points**, with real localized text. Exercise pointer entry and exit, keyboard access and material changes in the native window. If the Mac runtime or a necessary state is unavailable, report that gap as `unknown`; a web preview is not evidence for the native window.

Standalone web prototypes can run quick checks with Node 22+ and Chrome (override via `CHROME_PATH`). Authenticated in-app flows, full keyboard sweeps, fault injection, and visual regression belong in `ui-verification`—never treat a login page as the target page. Run only against trusted local files or authorized test environments.

```bash
node "$UI/scripts/look.mjs" 'demo/index.html#orders' --full --json
node "$UI/scripts/look.mjs" 'demo/index.html#orders' --widths=1440,375 --click='[data-open]' --expect='dialog[open]'
```

`--click` is repeatable and runs in order; `--expect` asserts the final visible state. Default widths are 1440/375, saving above-the-fold frames per width; `--full` captures scrolling frames. Scope covers the current document or the visible vertical scroll region of an open modal; structure is checked first and text contrast is sampled frame by frame, which does not cover every virtualized row, cross-origin iframe, or interaction. Per-width cap defaults to 9 frames (`--full` raises it to 120; override with `--max-frames=N`). Output goes to an isolated temp directory unless `--out` points to a new directory. `--allow-stock` skips stock framework and default-palette advisories.

Verify and fix `fix` items; `check` signals human judgment prompts; `unknown` marks states or scopes not covered. Exit code `0` means only that no blocking issues were found by this automated pass; `1` means issues were found or the run was incomplete; `2` means argument or dependency errors. Never report untested scope as passed. Summarize audits using [ship readiness](references/ship-readiness.md) and [output structure](references/output-adapters.md); for ordinary edits, state key decisions, checks performed, and limitations.
