---
name: design-foundations
description: "Numeric crosswalk across six official design systems (Apple HIG, Material 3, Fluent 2, Carbon, Atlassian, Ant Design): spacing, grids, breakpoints, touch/click target sizes, control density, type scale, border radius, and motion duration. Use when looking up vendor-specific values or auditing existing UI compliance. Start with ui-design for new or redesigned pages."
metadata:
  version: "1.1.0"
  verified: "2026-12-24"
---

# Design Foundations: A Unified Standard from Six Official Design Systems

Most of the polish in major-vendor interfaces comes from quantifiable constraints: a consistent base unit, a bounded spacing scale, explicit breakpoints, adequate target sizes, and a stable typographic hierarchy. This skill distills six public specifications into code-ready rules and highlights where they intersect.

- **Owns:** spatial systems (base unit, spacing scale, inner-vs-outer spacing relationships), grids and breakpoints, page structure (margins/gutters/panes), target sizes, control and table density, type scale, border radius, and reference baselines for motion duration.
- **Does not own:** visual style, color palettes, and brand direction (delegated to `ui-design`); project-specific color values, shell geometry, and motion implementations (delegated to the project's own design system and token specification); motion choreography details (delegated to `ui-animation`); browser verification (delegated to `ui-verification`).

## Precedence

When rules conflict, resolve in the following order (earlier entries take precedence):

1. Existing tokens and components already shipped in the project (the project's tokens/theme files, `DESIGN.md`, and UI conventions in `AGENTS.md`).
2. Project-level design system or domain design language skills, if present in the current repository.
3. The "Unified Standard" in this file.
4. Single-vendor specifications (individual files under `references/`). Cite a vendor-specific value directly only when the unified standard does not cover the case, and note the source in the handoff summary.

## Unified Standard (Intersection of Six Systems)

### 1. Base Unit: 4px Minimum Unit, 8px Rhythm

All six systems sit on a 4/8 grid: Fluent uses a 4px base; Material uses a 4dp baseline with most components aligned to 8dp; Atlassian and Ant Design use an 8px base; Carbon combines 2/4/8; and common Apple platform practice also follows an 8pt grid.

**Unified Spacing Scale (CSS Tokens / px):**

| Tier | Tokens and Values | Usage |
|---|---|---|
| Micro | `--space-2` (`2px`) · `--space-4` (`4px`) · `--space-6` (`6px`) · `--space-8` (`8px`) | Icon-to-text gaps, badge offsets, tight component internals; `2px` and `6px` for optical nudges |
| Component | `--space-12` (`12px`) · `--space-16` (`16px`) · `--space-20` (`20px`) · `--space-24` (`24px`) | Between controls, card padding, form row spacing, toolbar internals |
| Layout | `--space-32` (`32px`) · `--space-40` (`40px`) · `--space-48` (`48px`) · `--space-64` (`64px`) · `--space-80` (`80px`) | Between sections, page regions, empty-state breathing room |

- These values appear across Fluent, Carbon, Atlassian, and Ant Design tokens; prefer referencing `var(--space-*)` directly.
- Do not use off-scale values for `margin`, `padding`, `gap`, or `inset`; reserve `1px` for borders/strokes, and handle alignment inside third-party components via Flex/Grid alignment.

### 2. Proximity (Closer Inside, Farther Outside)

- Spacing between elements in the same group must be **smaller** than spacing between distinct groups; inter-group spacing should be at least **1.5–2x** intra-group spacing (e.g., 8 inside → 16 between; 12 inside → 24 between).
- Padding inside a card or container should be **at least equal to** the spacing between its child elements.
- Use the same spacing value across the entire page for identical structural relationships; avoid eyeballing per-element tweaks.
- A label must sit closer to the control it describes than to the preceding control.

### 3. Breakpoints and Window Size Classes

Adopt Material 3 window width classes as the default standard breakpoints, since they map cleanly onto Apple compact/regular, Ant Design, and Carbon tiers (see [references/crosswalk.md](references/crosswalk.md)):

| Class | Width | Page Margin | Navigation Pattern | Panes |
|---|---|---|---|---|
| Compact | `< 600px` | 16 | Drawer / bottom navigation | 1 |
| Medium | `600–839px` | 24 | Collapsed icon rail | 1 (optional 2) |
| Expanded | `840–1199px` | 24 | Icon rail or collapsible sidebar | 1–2 |
| Large | `1200–1599px` | 24 | Persistent sidebar | 2 |
| Extra-large | `≥ 1600px` | 24 | Persistent sidebar | 2–3, or cap content max width |

The values above are recommended starting points, not hard compliance gates. Existing breakpoints and container rules take precedence. Decide when to wrap, collapse secondary panes, or switch between list and detail views based on minimum readable width, copy length, and adjacent actions—not solely on device brand or viewport width.
- In brownfield projects, do not opportunistically reorganize unrelated breakpoints. Prefer letting components reflow with available space; keep key columns, row identifiers, and discoverable local scrolling in tables to avoid full-page horizontal overflow. Preserve selection, input state, and return paths across collapse transitions.
- Test 1px below and above each affected breakpoint, the narrowest target viewport, tablet split screen, and wide screens. For mobile, start from 320 / 375 and cover long text, enlarged font scaling, landscape orientation, safe areas, and soft-keyboard occlusion. On touch-capable devices, also test coarse pointers at wide viewports.

### 4. Target Sizes

| Context | Minimum Interactive Target | Basis |
|---|---|---|
| Desktop pointer (mouse/trackpad) | `24×24px`; standard control height `32px` | WCAG 2.2 SC 2.5.8 (AA), Fluent/Ant Design default control height |
| Touch Web / mobile | `44×44px` (`48×48dp` in Material) | Apple HIG, WCAG 2.5.5 (AAA), Material |
| iOS native | `44×44pt` (min `28×28pt`) | Apple HIG |
| macOS native | `28×28pt` (min `20×20pt`) | Apple HIG |

Icon buttons may be visually smaller, but expand the hit area with padding or pseudo-elements; leave at least `8px` between adjacent interactive targets.

### 5. Control and Table Density

| Density | Control Height | Table Row Height | Basis |
|---|---|---|---|
| Compact | `24px` | `28–32px` | Ant Design small, Fluent small, Carbon sm row |
| Default | `32px` | `36–40px` | Ant Design / Fluent medium, Carbon md row |
| Comfortable | `40px` | `48px` | Ant Design large, Carbon lg field |

When a project already defines table density conventions, follow those instead of introducing a parallel scale.

### 6. Font Size and Line Height

- Business-application body baseline is **14px** (`--text-base`) with line height **1.5** (`--leading-normal`). Ant Design, Fluent, Carbon, and Atlassian all use 14px body text.
- For utility/tool pages, restrict the type scale to (hero headlines on showcase pages follow the style selected in `ui-design` and are exempt): `--text-xs` (`12px`), `--text-base` (`14px`), `--text-md` (`16px`), `--text-lg` (`20px`), `--text-xl` (`24px`), `--text-2xl` (`28px`), `--text-3xl` (`32px`); showcase hero headings may reach `38px` or `48px`.
- Set `letter-spacing: 0` on CJK headings and body copy (never negative letter-spacing); enable `font-variant-numeric: tabular-nums` and right-align currency, hours, metrics, and numeric table columns.
- Minimum font size for CJK interfaces is `12px`; differentiate secondary metadata with color or weight rather than shrinking type further.
- Keep paragraph line length within `60–80` characters (roughly `35–45` CJK characters); on wide screens, cap the body container max width or switch to multi-pane layouts.
- Apple native reference: iOS Body 17pt, macOS Body 13pt (default Dynamic Type tier).

### 7. Border Radius and Elevation

- Pick radii from a single scale: `2` `4` `6` `8` `12` `16`. Scale up with container size; for nested elements, inner radius = outer radius − gap/padding.
- Communicate hierarchy primarily through surface color steps (background → card → popover/overlay); reserve shadows for elements that genuinely float above the canvas (dropdowns, dialogs, items being dragged).

### 8. Motion Duration and Easing

- Small elements (hover, check/toggle): `100–150ms`; medium (dropdown, tooltip): `150–250ms`; large surfaces (drawer, dialog, page): `180–240ms`. Exits run roughly one-third faster than entrances.
- Use decelerating curves for entrances and accelerating curves for exits. Material 3's standard curve `cubic-bezier(0.2, 0, 0, 1)` works well as a general decelerating default.
- Always honor `prefers-reduced-motion: reduce`.

## Workflow

1. **Choose window size classes:** identify the primary width class and any additional classes the page must support.
2. **Define structure:** pick the navigation pattern, pane count, page margins, and pane spacer for each class.
3. **Assign spacing:** classify each relationship first (micro / component / layout), pull values from the scale, and apply them consistently across the page.
4. **Check density and targets:** verify control heights, table row heights, and hit areas against sections 4 and 5.
5. **Check typography:** verify font sizes stay on the scale and line height and measure meet section 6.
6. **Verify in browser:** run `ui-verification`'s viewport-stress and target-size probes on risk-selected viewports to measure effective hit areas. Remember that 44×44 is a touch-product baseline, not a universal WCAG AA threshold.

## Quick Self-Check

```bash
# Point SRC at your frontend source directory, e.g. SRC=apps/web/src
# Off-scale spacing values (excludes 1px borders; review hits manually)
rg -n --glob '*.{vue,css,scss}' \
  -e '(margin|padding|gap|inset|top|right|bottom|left)[a-z-]*\s*:\s*[^;]*\b(5|7|9|10|11|13|14|15|18|22|26|30)px' \
  "${SRC:-src}"

# Non-standard breakpoints
rg -n --glob '*.{vue,css,scss}' -e '@media[^{]*\((max|min)-width:\s*[0-9]+px' "${SRC:-src}" \
  | rg -v -e '(599|600|839|840|1199|1200|1599|1600)px'
```

## Reference Files

| File | When to Read |
|---|---|
| [references/crosswalk.md](references/crosswalk.md) | Side-by-side comparison of spacing, breakpoints, density, font sizes, border radius, and motion across all six systems, or converting a vendor value into the current project |
| [references/apple-hig.md](references/apple-hig.md) | iOS native apps, macOS-inspired desktop web UX, Dynamic Type, safe areas |
| [references/material3-layout.md](references/material3-layout.md) | Responsive page structure, panes, canonical layouts (list-detail, supporting pane, feed), motion tokens |
| [references/fluent2-layout.md](references/fluent2-layout.md) | 4px spacing system, semantic spacing tokens, border radius and strokes, motion durations |
| [references/carbon-spacing-grid.md](references/carbon-spacing-grid.md) | 2px–160px spacing tokens, 2x Grid, table row and field heights |
| [references/atlassian-spacing.md](references/atlassian-spacing.md) | Spacing token naming, when to use small/medium/large spacing, negative spacing |
| [references/antd-layout.md](references/antd-layout.md) | 24-column grid, gutters, breakpoints, size/margin/padding tokens, control heights |
| [references/sources.md](references/sources.md) | Official links, verification date, and how to re-verify |
