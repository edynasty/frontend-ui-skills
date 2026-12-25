# Atlassian Design System: Spacing Management

Use for: naming spacing tokens, deciding when to use small/medium/large spacing, negative spacing, and project-wide spacing governance.

## Token Naming and Values

Base unit is `8px`; the numeric suffix represents a percentage of 8px (`space.100` = 100% × 8px). The CSS variable form is `var(--ds-space-100)`.

| Token | px | Token | px |
|---|---|---|---|
| `space.0` | 0 | `space.250` | 20 |
| `space.025` | 2 | `space.300` | 24 |
| `space.050` | 4 | `space.400` | 32 |
| `space.075` | 6 | `space.500` | 40 |
| `space.100` | 8 | `space.600` | 48 |
| `space.150` | 12 | `space.800` | 64 |
| `space.200` | 16 | `space.1000` | 80 |

Negative spacing: `space.negative.025` (-2), `.050` (-4), `.075` (-6), `.100` (-8), `.150` (-12), `.200` (-16), `.250` (-20), `.300` (-24), `.400` (-32). Use only to offset a component's built-in padding or align an element flush to an outer edge—never to create overlapping layouts.

## Usage Tiers

| Range | Tokens | Usage |
|---|---|---|
| Small | `space.0`–`space.100` (0–8px) | Component internals and tight clusters: icon-to-text, tag groups, button groups |
| Medium | `space.150`–`space.300` (12–24px) | Larger component internals and inter-component gaps: card padding, spacing between form fields |
| Large | `space.400`–`space.1000` (32–80px) | Page layout: between sections and major page regions |

## Governance Principles

- **Use tokens only, not raw numbers.** Centralizing spacing in tokens enables global adjustments and easier code review.
- **Let layout primitives own gaps:** use container `gap` (Stack/Inline) to control spacing between children instead of putting margins on individual children.
- **Separate padding from gap:** the container defines its own padding; `gap` defines the distance between its children.
- **Keep relationships consistent:** elements sharing the same relationship use the same token rather than "looks close enough" values.
- **Adjustable density:** support compact/comfortable modes by remapping token values rather than editing every page.

## Breakpoints and Grid

| Breakpoint | Starting Width |
|---|---|
| xxs | 0 |
| xs | 480px |
| sm | 768px |
| md | 1024px |
| lg | 1440px |
| xl | 1768px |

12-column grid (to verify: gutters and margins vary by breakpoint; check `atlassian.design/foundations/grid`).

## Typography

Body `14px / 20px` (`font.body`), small `12px / 16px` (`font.body.small`), large `16px / 24px`.

## Applying to Projects

- When a project lacks spacing tokens, adopt Atlassian's naming scheme—e.g. `--space-050: 4px; --space-100: 8px; --space-150: 12px; --space-200: 16px; --space-300: 24px; --space-400: 32px;`—in the global token file. Numeric suffixes denote scale steps, so names remain stable across density modes.
- Rollout order: adopt in new components first, then replace hard-coded px values opportunistically while editing legacy pages rather than doing a big-bang rewrite.
