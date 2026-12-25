# Google Material Design 3: Adaptive Layout

Use for: responsive page structure, multi-pane layouts, width-driven navigation switching, and motion and shape tokens.

## Window Size Classes

| Class | Width | Typical Devices | Margin | Panes | Recommended Navigation |
|---|---|---|---|---|---|
| Compact | `< 600dp` | Portrait phones | 16dp | 1 | Bottom navigation bar, modal drawer |
| Medium | `600–839dp` | Portrait tablets, unfolded foldables (portrait) | 24dp | 1 (recommended), up to 2 | Navigation rail |
| Expanded | `840–1199dp` | Landscape tablets, small desktop windows | 24dp | 1–2 | Navigation rail or drawer |
| Large | `1200–1599dp` | Desktop | 24dp | 1–2 | Permanent drawer or expanded rail |
| Extra-large | `≥ 1600dp` | Ultrawide displays | 24dp | 1–3 | Permanent drawer |

Height classes: Compact `< 480dp`, Medium `480–899dp`, Expanded `≥ 900dp`. Landscape phones combine "Medium width + Compact height"—inspect fixed headers and bottom action bars carefully in that state.

On the web, map `dp` directly to CSS `px`.

## Page Structure Elements

- **Margin:** distance between content and the left/right edges of the viewport. 16 for Compact, 24 for all other classes.
- **Pane:** container holding a cohesive group of content. Panes can be fixed-width or flexible; common fixed-pane widths are `360dp` (Expanded) / `412dp` (Large and above) (to verify).
- **Spacer:** gap between adjacent panes, fixed at `24dp`; for resizable panes, place the drag handle inside the spacer.
- **Column:** columns may still organize content inside a pane, but the pane is the primary structural unit.

## Canonical Layouts

| Layout | Best For | Compact | Medium+ |
|---|---|---|---|
| List-detail | Customer list + plan details, task list + task details | Split list and detail into two screens | Side-by-side list (left) and detail (right) |
| Supporting pane | Primary editor + properties/AI analysis sidebar | Move supporting content to a bottom sheet | Fixed supporting pane on the right |
| Feed | Card overviews, dashboards | Single column | Multi-column grid scaling with width |

In business applications, "left tree/list + right detail table" and "primary editor + AI/properties sidebar" map directly to the first two patterns.

## Spacing and Sizing

- Baseline grid is `4dp`; most component sizes and spacing step in `8dp` increments, using `4dp` for icon and typographic details.
- Minimum target size is `48×48dp`; visual elements may be smaller, provided the hit area is padded to meet the threshold.

## Shape Tokens (Border Radius)

| Token | Value |
|---|---|
| none | 0 |
| extra-small | 4dp |
| small | 8dp |
| medium | 12dp |
| large | 16dp |
| extra-large | 28dp |
| full | 50% (pill/circle) |

## Motion Tokens

| Easing | Value | Usage |
|---|---|---|
| standard | `cubic-bezier(0.2, 0, 0, 1)` | On-screen movement and state changes |
| standard-accelerate | `cubic-bezier(0.3, 0, 1, 1)` | Exiting the screen |
| standard-decelerate | `cubic-bezier(0, 0, 0, 1)` | Entering the screen |
| emphasized-decelerate | `cubic-bezier(0.05, 0.7, 0.1, 1)` | Emphasized entrances |
| emphasized-accelerate | `cubic-bezier(0.3, 0, 0.8, 0.15)` | Emphasized exits |

| Duration | Value |
|---|---|
| short1–4 | 50 / 100 / 150 / 200ms |
| medium1–4 | 250 / 300 / 350 / 400ms |
| long1–4 | 450 / 500 / 550 / 600ms |
| extra-long1–4 | 700 / 800 / 900 / 1000ms |

Use `short` for small widgets, `medium` for large surfaces such as drawers and dialogs, and `long` for page-level transitions.

## Applying to Projects

- Adopt the width classes in this table directly as breakpoints (see section 3 of `SKILL.md`).
- Shell: hide the sidebar into a drawer on Compact; default to a collapsed icon rail on Medium/Expanded; keep it permanently expanded on Large and above.
- List-detail views: use a 24px pane spacer; switch to two-step navigation or a drawer on Compact rather than squeezing two panes side by side.
