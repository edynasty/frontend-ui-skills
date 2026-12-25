# Ant Design: 24-Column Grid and Layout Specification

Use for: back-office forms and list layouts, grid columns, and size tokens. Ant Design's enterprise back-office scenarios align closely with most business applications.

## Design Principles (Layout-Related)

- **Proximity:** group related content close together and separate unrelated content; spacing magnitude expresses relationship strength.
- **Alignment:** align text, form labels, and data columns to shared baselines; right-align numbers.
- **Contrast:** distinguish hierarchy through font size, weight, color, and whitespace rather than adding extra borders.
- **Repetition:** keep styling and spacing identical for recurring elements across pages.

## Base Unit and Space

- Base unit is `8px`; common spacing values are multiples of 8, using 4 below 8.
- Three standard layout spacing tiers: small `8px`, medium `16px`, large `24px`.
- Recommended design-artboard baseline width: `1440px`.

## 24-Column Grid

- Divide each row into 24 equal columns; express column width with `span` (`span=12` for half, `8` for one-third, `6` for one-quarter).
- Recommended gutter values follow `8n`: `8`, `16`, `24`, `32`. Gutters can vary by breakpoint, e.g. `{ xs: 8, sm: 16, md: 24, lg: 32 }`.
- Common form layouts: 3 fields per row with `span=8`, or 4 fields per row with `span=6`; align labels and controls on the same grid.

## Breakpoints

| Name | Width |
|---|---|
| xs | `< 576px` |
| sm | `≥ 576px` |
| md | `≥ 768px` |
| lg | `≥ 992px` |
| xl | `≥ 1200px` |
| xxl | `≥ 1600px` |

## Size Tokens (v5 Defaults)

| Size | margin* / padding* | size* | Value |
|---|---|---|---|
| XXS | marginXXS / paddingXXS | sizeXXS | 4 |
| XS | marginXS / paddingXS | sizeXS | 8 |
| SM | marginSM / paddingSM | sizeSM | 12 |
| Default | margin / padding | size | 16 |
| MD | marginMD / paddingMD | sizeMD | 20 |
| LG | marginLG / paddingLG | sizeLG | 24 |
| XL | marginXL / paddingXL | sizeXL | 32 |
| XXL | marginXXL | sizeXXL | 48 |

## Controls, Typography, Border Radius, and Motion

| Item | Token | Value |
|---|---|---|
| Control height | controlHeightSM / controlHeight / controlHeightLG | 24 / 32 / 40 |
| Body | fontSize / lineHeight | 14px / 1.5714 (22px) |
| Small / Large | fontSizeSM / fontSizeLG | 12 / 16 |
| Headings | fontSizeHeading1–5 | 38 / 30 / 24 / 20 / 16 |
| Border radius | borderRadiusSM / borderRadius / borderRadiusLG | 4 / 6 / 8 |
| Motion duration | motionDurationFast / Mid / Slow | 0.1s / 0.2s / 0.3s |

## Applying to Projects

- Form layouts: implement the 24-column model with CSS Grid (`grid-template-columns: repeat(24, minmax(0, 1fr))` or field-based `repeat(auto-fill, minmax(280px, 1fr))`) using gutters of 16 or 24.
- Standardize breakpoints on Material 3; when comparing against Ant Design tiers, `992` and `1200` correspond closely to `840` and `1200`—do not mix the two systems.
- 14px body text and 32px controls are sound back-office defaults; follow the project's design language or product tokens for border radius.
