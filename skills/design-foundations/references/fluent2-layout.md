# Microsoft Fluent 2: 4px Spacing System

Use for: spacing token naming, compact productivity interfaces, border radius and stroke widths, and motion durations and curves.

## Base Unit and Global Size Scale

Fluent 2 uses a **4px** base unit and adds nudge values such as 2px, 6px, and 10px. Global size tokens (`size*`):

| Token | Value | Token | Value |
|---|---|---|---|
| sizeNone | 0 | size200 | 20 |
| size20 | 2 | size240 | 24 |
| size40 | 4 | size280 | 28 |
| size60 | 6 | size320 | 32 |
| size80 | 8 | size360 | 36 |
| size100 | 10 | size400 | 40 |
| size120 | 12 | size480 | 48 |
| size160 | 16 | size520 | 52 |
|  |  | size560 | 56 |

## Semantic Spacing Tokens

Horizontal and vertical tokens are named separately (`spacingHorizontal*` / `spacingVertical*`) with identical values:

| Suffix | Value | Typical Usage |
|---|---|---|
| None | 0 | — |
| XXS | 2 | Tiny gaps, focus-ring offset |
| XS | 4 | Icon-to-text, tight inline spacing |
| SNudge | 6 | Optical alignment nudge |
| S | 8 | Small-control padding, spacing between related elements |
| MNudge | 10 | Optical alignment nudge |
| M | 12 | Control padding, spacing between form elements |
| L | 16 | Card padding, group spacing |
| XL | 20 | Larger group spacing |
| XXL | 24 | Section padding |
| XXXL | 32 | Between sections |

Rule: choose the semantic token first, then inspect its numeric value; reserve Nudge values for compensating optical imbalance in icons or glyphs.

## Layout and Breakpoints

- Grids consist of columns, gutters, and margins—all multiples of 4 that grow as the window widens.
- Fluent UI Web responsive breakpoints (to verify; Fluent 2 docs describe device classes): small `320–479`, medium `480–639`, large `640–1023`, x-large `1024–1365`, xx-large `1366–1919`, xxx-large `≥ 1920`. Standardize on Material 3 breakpoints; keep this table for reference only.

## Border Radius and Strokes

| Radius Token | Value | Stroke Token | Value |
|---|---|---|---|
| borderRadiusNone | 0 | strokeWidthThin | 1 |
| borderRadiusSmall | 2 | strokeWidthThick | 2 |
| borderRadiusMedium | 4 | strokeWidthThicker | 3 |
| borderRadiusLarge | 6 | strokeWidthThickest | 4 |
| borderRadiusXLarge | 8 |  |  |
| borderRadiusCircular | 10000px |  |  |

## Control Sizes

Buttons and inputs: small `24px`, medium `32px` (default), large `40px`.

## Motion Tokens

| Duration Token | Value | Curve Token | Value |
|---|---|---|---|
| durationUltraFast | 50ms | curveDecelerateMid | `cubic-bezier(0, 0, 0, 1)` |
| durationFaster | 100ms | curveDecelerateMax | `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| durationFast | 150ms | curveAccelerateMid | `cubic-bezier(1, 0, 1, 1)` |
| durationNormal | 200ms | curveAccelerateMax | `cubic-bezier(0.9, 0.1, 1, 0.2)` |
| durationGentle | 250ms | curveEasyEase | `cubic-bezier(0.33, 0, 0.67, 1)` |
| durationSlow | 300ms | curveEasyEaseMax | `cubic-bezier(0.8, 0, 0.2, 1)` |
| durationSlower | 400ms | curveLinear | `linear` |
| durationUltraSlow | 500ms |  |  |

Use Decelerate for entrances, Accelerate for exits, and EasyEase for on-screen movement.

## Applying to Projects

- Spacing values match the unified scale in `SKILL.md`; treat Fluent's `10px` (MNudge) strictly as an optical nudge, not a standard spacing step.
- Most component libraries such as VXE, Element Plus, and Ant Design default to 32px control heights, matching Fluent medium; compact mode uses 24px.
