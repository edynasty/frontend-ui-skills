# 来源与复核

核对日期：**2026-12-24**。下列页面均公开免费。数值变化时只更新对应 reference 文件和本表的日期，不要在 SKILL.md 里散落新数值。

| 规范 | 官方页面 | 本 Skill 使用的内容 |
|---|---|---|
| Apple Human Interface Guidelines | https://developer.apple.com/design/human-interface-guidelines/ （Layout、Typography、Accessibility、Motion 子页） | 安全区与布局边距、尺寸类别、点击区域、Dynamic Type 字号、减少动态效果 |
| Google Material Design 3 | https://m3.material.io/foundations/layout/applying-layout/window-size-classes 、https://m3.material.io/foundations/layout/understanding-layout/overview | 窗口宽度类别、边距、窗格与间隔、规范布局、形状与动效 Token |
| Microsoft Fluent 2 | https://fluent2.microsoft.design/layout 、https://fluent2.microsoft.design/design-tokens | 4px 基准、全局尺寸阶梯、语义间距、圆角/描边、动效时长与曲线 |
| IBM Carbon | https://carbondesignsystem.com/elements/spacing/overview/ 、https://carbondesignsystem.com/elements/2x-grid/overview/ | `$spacing-01`–`$spacing-13`、2x Grid、字段与表格行高、动效 |
| Atlassian Design System | https://atlassian.design/foundations/spacing 、https://atlassian.design/foundations/grid | `space.*` Token 与用法分层、负间距、断点 |
| Ant Design | https://ant.design/docs/spec/layout 、https://ant.design/components/grid 、https://ant.design/docs/react/customize-theme | 24 栏栅格、栅格间隔、断点、`size*`/`margin*`/`padding*` Token、控件高度 |
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/#target-size-minimum | 2.5.8 目标尺寸最小值 24×24 CSS px（AA） |

## 复核方式

1. 打开上表页面，确认数值仍一致；Token 型数值优先看各家的开源包：
   - Fluent：`@fluentui/tokens`（`spacingHorizontal*`、`borderRadius*`、`duration*`、`curve*`）
   - Carbon：`@carbon/layout`（`spacing01`…）、`@carbon/motion`
   - Atlassian：`@atlaskit/tokens`（`space.*`）
   - Ant Design：`antd` 的 `theme.getDesignToken()`（`sizeXS`、`controlHeight`…）
   - Material：`@material/web` 的 `md.sys.motion.*`、`md.sys.shape.*`
2. 有差异时以官方页面为准，修改对应 reference 并更新 SKILL.md frontmatter 的 `verified` 日期。
3. 标注"待复核"的条目来自非 Token 页面或旧版文档，引用前必须先走第 1 步。
