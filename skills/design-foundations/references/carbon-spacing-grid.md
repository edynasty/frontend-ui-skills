# IBM Carbon: 2px–160px Spacing and 2x Grid

Use for: data-dense enterprise interfaces, table row heights, field heights, and grid layouts.

## Spacing Tokens

| Token | rem | px | Common Usage |
|---|---|---|---|
| `$spacing-01` | 0.125 | 2 | Tiny hair-width gap |
| `$spacing-02` | 0.25 | 4 | Icon-to-text gap |
| `$spacing-03` | 0.5 | 8 | Tight component internals |
| `$spacing-04` | 0.75 | 12 | Between controls |
| `$spacing-05` | 1 | 16 | Card padding, standard component spacing |
| `$spacing-06` | 1.5 | 24 | Between groups |
| `$spacing-07` | 2 | 32 | Within sections |
| `$spacing-08` | 2.5 | 40 | Between sections |
| `$spacing-09` | 3 | 48 | Larger sections |
| `$spacing-10` | 4 | 64 | Page regions |
| `$spacing-11` | 5 | 80 | Page regions |
| `$spacing-12` | 6 | 96 | Large whitespace |
| `$spacing-13` | 10 | 160 | Hero/showcase large whitespace |

`01–05` are mostly used inside and between components; `06` and above are used for layout. Carbon's "mini unit" is `8px`, and most grid and component dimensions are multiples of it.

## 2x Grid

| Breakpoint | Width | Columns | Page Margin |
|---|---|---|---|
| sm | `320–671px` | 4 | 0 (columns carry 16px side padding) |
| md | `672–1055px` | 8 | 16px |
| lg | `1056–1311px` | 16 | 16px |
| xlg | `1312–1583px` | 16 | 16px |
| max | `≥ 1584px` | 16 | 24px |

- Gutter modes: wide `32px` (16px on each side of a column, default), narrow `16px`, condensed `1px` (tightly abutted cards/tiles).
- "2x" refers to doubling relationships in layout dimensions: element widths and spacing favor multiples of 2 for crisp alignment.

## Field and Table Density

| Element | sm | md | lg |
|---|---|---|---|
| Input/select height | 32px | 40px (default) | 48px |

| Table Row Size | Row Height |
|---|---|
| xs | 24px |
| sm | 32px |
| md | 40px |
| lg (default) | 48px |
| xl | 64px |

## Typography (IBM Plex, 14px Body)

| Token | Size / Line Height |
|---|---|
| label-01 / helper-text-01 | 12 / 16 |
| body-compact-01 | 14 / 18 |
| body-01 | 14 / 20 |
| body-compact-02 / body-02 | 16 / 22 (compact) / 24 |
| heading-01 | 14 / 18 (Semibold) |
| heading-02 | 16 / 24 (Semibold) |
| heading-03 | 20 / 28 |
| heading-04 | 28 / 36 |
| heading-05 | 32 / 40 |

## Motion

| Duration Token | Value | Usage |
|---|---|---|
| fast-01 | 70ms | Micro-interactions (buttons, switches) |
| fast-02 | 110ms | Micro-interactions, small-element fade-ins |
| moderate-01 | 150ms | Small-element expansion |
| moderate-02 | 240ms | Medium-element expansion, tooltips |
| slow-01 | 400ms | Large-element expansion, dialogs |
| slow-02 | 700ms | Background/large-surface transitions |

| Curve | productive | expressive |
|---|---|---|
| standard | `cubic-bezier(0.2, 0, 0.38, 0.9)` | `cubic-bezier(0.4, 0.14, 0.3, 1)` |
| entrance | `cubic-bezier(0, 0, 0.38, 0.9)` | `cubic-bezier(0, 0, 0.3, 1)` |
| exit | `cubic-bezier(0.2, 0, 1, 0.9)` | `cubic-bezier(0.4, 0.14, 1, 1)` |

Use `productive` curves for operational business UI; reserve `expressive` curves for onboarding and emphasis moments.

## Applying to Projects

- The unified spacing scale maps 1-to-1 to Carbon `01–11` (omitting `96` and `160`, which back-office pages rarely need).
- Carbon's default 48px table row height is relatively spacious; follow the project's own density specification when one exists.
- Border radius: Carbon is largely square (`0`); follow the project's design language for other products.
