# Six-System Crosswalk

Side-by-side comparison of matching decisions across all six design systems; the final column lists the recommended value. Blank cells indicate that a system does not publish an equivalent token.

## 1. Spacing Scale (px)

| Unified Scale | Fluent 2 | Carbon | Atlassian | Ant Design | Material 3 | Recommended |
|---|---|---|---|---|---|---|
| 2 | XXS | `$spacing-01` | `space.025` |  |  | Fine-tune |
| 4 | XS | `$spacing-02` | `space.050` | XXS | 4dp | ✓ |
| 6 | SNudge |  | `space.075` |  |  | Fine-tune |
| 8 | S | `$spacing-03` | `space.100` | XS | 8dp | ✓ |
| 12 | M | `$spacing-04` | `space.150` | SM | 12dp | ✓ |
| 16 | L | `$spacing-05` | `space.200` | Default | 16dp (Compact margin) | ✓ |
| 20 | XL |  | `space.250` | MD |  | ✓ |
| 24 | XXL | `$spacing-06` | `space.300` | LG | 24dp (margin/pane spacer) | ✓ |
| 32 | XXXL | `$spacing-07` | `space.400` | XL | 32dp | ✓ |
| 40 | size400 | `$spacing-08` | `space.500` |  |  | ✓ |
| 48 | size480 | `$spacing-09` | `space.600` | XXL |  | ✓ |
| 64 |  | `$spacing-10` | `space.800` |  |  | ✓ |
| 80 |  | `$spacing-11` | `space.1000` |  |  | ✓ |

Apple HIG does not define spacing tokens; common practice uses an 8pt grid and 16–20pt iOS layout margins.

## 2. Breakpoints

| Material 3 (Recommended Standard) | Apple | Ant Design | Carbon | Atlassian | Fluent UI (Reference) |
|---|---|---|---|---|---|
| Compact `< 600` | width compact | xs `< 576`, sm `≥ 576` | sm `320–671` | xxs `0`, xs `480` | small/medium `< 640` |
| Medium `600–839` | iPad split screen, etc. | md `≥ 768` | md `672–1055` | sm `768` | large `640–1023` |
| Expanded `840–1199` | width regular | lg `≥ 992` | md/lg | md `1024` | x-large `1024–1365` |
| Large `1200–1599` | width regular | xl `≥ 1200` | lg `1056`, xlg `1312` | lg `1440` | xx-large `1366–1919` |
| Extra-large `≥ 1600` | width regular | xxl `≥ 1600` | max `≥ 1584` | xl `1768` | xxx-large `≥ 1920` |

## 3. Grids and Page Structure

| System | Columns | Gutter | Page Margin |
|---|---|---|---|
| Material 3 | Pane-based | Pane spacer 24 | 16 / 24 |
| Ant Design | 24 | 8n (8/16/24/32) | Typically 24 in mockups |
| Carbon | 4 / 8 / 16 | 32 (wide) / 16 / 1 | 0 / 16 / 24 |
| Atlassian | 12 | Varies by breakpoint | Varies by breakpoint |
| Fluent 2 | Varies by breakpoint | Multiples of 4 | Multiples of 4 |
| **Recommended** | Panes + 24-column content area | Pane spacer 24, forms 16/24 | Compact 16, standard content area 24 |

## 4. Target Sizes and Control Heights

| System | Minimum Target Size | Control Height (Small / Default / Large) |
|---|---|---|
| Apple | iOS 44pt, macOS 28pt | macOS standard control ~22pt (to verify) |
| Material 3 | 48dp | Button 40dp (to verify) |
| Fluent 2 | — | 24 / 32 / 40 |
| Carbon | — | 32 / 40 / 48 |
| Ant Design | — | 24 / 32 / 40 |
| WCAG 2.2 | AA 24×24, AAA 44×44 | — |
| **Recommended** | Desktop 24×24, touch 44×44 | 24 / 32 / 40 (most component libraries default to 32) |

## 5. Table Row Height

| Carbon | Ant Design (middle / small) | Recommended |
|---|---|---|
| 24 / 32 / 40 / 48 (default) / 64 | ~47 / 39 (incl. padding, to verify) | Compact 28–32 / Default 36–40 / Comfortable 48 |

## 6. Body Font Size and Line Height

| Apple iOS / macOS | Material 3 body-medium | Fluent body1 | Carbon body-01 | Atlassian body | Ant Design | Recommended |
|---|---|---|---|---|---|---|
| 17pt / 13pt | 14 / 20 | 14 / 20 | 14 / 20 | 14 / 20 | 14 / 22 | 14 / 1.5 |

## 7. Border Radius

| Material 3 | Fluent 2 | Ant Design | Carbon | Recommended |
|---|---|---|---|---|
| 4 / 8 / 12 / 16 / 28 / full | 2 / 4 / 6 / 8 / circular | 4 / 6 / 8 | Mostly 0 | 2 / 4 / 6 / 8 / 12 / 16 / 999 |

## 8. Motion

| System | Entrance Curve | Exit Curve | Typical Duration |
|---|---|---|---|
| Material 3 | standard `(0.2,0,0,1)` | standard-accelerate `(0.3,0,1,1)` | 50–600ms |
| Fluent 2 | DecelerateMid `(0,0,0,1)` | AccelerateMid `(1,0,1,1)` | 50–500ms |
| Carbon productive | entrance `(0,0,0.38,0.9)` | exit `(0.2,0,1,0.9)` | 70–700ms |
| Ant Design | ease-out family | ease-in family | 100 / 200 / 300ms |
| Apple | System spring animations | — | Respects Reduce Motion |

## 9. Relationship Between Project Shell Contracts and the Unified Scale

Existing product shells usually lock in a set of contractual dimensions (such as top-bar height, sidebar width, tab-bar height, and scrollbar width). They exist to preserve consistency with the established shell and upstream patterns—do not alter them casually even if they fall off the unified scale. The unified scale primarily governs **page content areas** (card internals, forms, lists, detail views, and empty states).
