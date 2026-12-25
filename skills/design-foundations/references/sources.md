# Sources and Verification

Last verified: **2026-12-24**. All pages below are publicly accessible and free. When values change, update only the corresponding reference file and the date in this table—do not scatter updated numbers across `SKILL.md`.

| Specification | Official Page | Content Used in This Skill |
|---|---|---|
| Apple Human Interface Guidelines | https://developer.apple.com/design/human-interface-guidelines/ (Layout, Typography, Accessibility, and Motion subpages) | Safe areas and layout margins, size classes, target sizes, Dynamic Type sizes, Reduce Motion |
| Google Material Design 3 | https://m3.material.io/foundations/layout/applying-layout/window-size-classes , https://m3.material.io/foundations/layout/understanding-layout/overview | Window width classes, margins, panes and spacers, canonical layouts, shape and motion tokens |
| Microsoft Fluent 2 | https://fluent2.microsoft.design/layout , https://fluent2.microsoft.design/design-tokens | 4px base unit, global size scale, semantic spacing, radius/stroke tokens, motion durations and curves |
| IBM Carbon | https://carbondesignsystem.com/elements/spacing/overview/ , https://carbondesignsystem.com/elements/2x-grid/overview/ | `$spacing-01`–`$spacing-13`, 2x Grid, field and table row heights, motion |
| Atlassian Design System | https://atlassian.design/foundations/spacing , https://atlassian.design/foundations/grid | `space.*` tokens and usage tiers, negative spacing, breakpoints |
| Ant Design | https://ant.design/docs/spec/layout , https://ant.design/components/grid , https://ant.design/docs/react/customize-theme | 24-column grid, gutters, breakpoints, `size*`/`margin*`/`padding*` tokens, control heights |
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/#target-size-minimum | SC 2.5.8 Target Size (Minimum) 24×24 CSS px (AA) |

## How to Re-Verify

1. Open the pages above and confirm the values still match; for token-backed values, inspect each vendor's open-source package first:
   - Fluent: `@fluentui/tokens` (`spacingHorizontal*`, `borderRadius*`, `duration*`, `curve*`)
   - Carbon: `@carbon/layout` (`spacing01`…), `@carbon/motion`
   - Atlassian: `@atlaskit/tokens` (`space.*`)
   - Ant Design: `antd` `theme.getDesignToken()` (`sizeXS`, `controlHeight`…)
   - Material: `@material/web` (`md.sys.motion.*`, `md.sys.shape.*`)
2. When discrepancies appear, treat the official page as authoritative, update the corresponding reference file, and bump the `verified` date in `SKILL.md` frontmatter.
3. Entries marked "to verify" come from non-token pages or legacy docs; complete step 1 before citing them as binding values.
