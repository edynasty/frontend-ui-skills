# Ant Design：24 栏栅格与布局规范

适用：中后台表单与列表布局、栅格分栏、尺寸 Token。Ant Design 的中后台场景与大多数企业业务系统最接近。

## 设计原则（与布局相关）

- **亲密性**：相关内容靠近，无关内容拉开；间距大小表达关系强弱。
- **对齐**：文字、表单标签、数据列按统一基线对齐；数字右对齐。
- **对比**：用字号、字重、颜色和留白区分主次，而不是加边框。
- **重复**：相同元素在不同页面保持同样的样式与间距。

## 基准与空间

- 基准单位 `8px`；常用间距为 8 的倍数，小于 8 时使用 4。
- 布局规范中的三档常用间距：小 `8px`、中 `16px`、大 `24px`。
- 设计稿基准宽度推荐 `1440px`。

## 24 栏栅格

- 一行分 24 等份，列宽用 `span` 表示（`span=12` 为一半，`8` 为三分之一，`6` 为四分之一）。
- 栅格间隔（gutter）推荐 `8n` 取值：`8`、`16`、`24`、`32`；可以按断点设置不同间隔，例如 `{ xs: 8, sm: 16, md: 24, lg: 32 }`。
- 表单常见布局：一行 3 个字段 `span=8`，一行 4 个字段 `span=6`；标签与控件在同一栅格内对齐。

## 断点

| 名称 | 宽度 |
|---|---|
| xs | `< 576px` |
| sm | `≥ 576px` |
| md | `≥ 768px` |
| lg | `≥ 992px` |
| xl | `≥ 1200px` |
| xxl | `≥ 1600px` |

## 尺寸 Token（v5 默认值）

| 尺寸 | margin* / padding* | size* | 值 |
|---|---|---|---|
| XXS | marginXXS / paddingXXS | sizeXXS | 4 |
| XS | marginXS / paddingXS | sizeXS | 8 |
| SM | marginSM / paddingSM | sizeSM | 12 |
| 默认 | margin / padding | size | 16 |
| MD | marginMD / paddingMD | sizeMD | 20 |
| LG | marginLG / paddingLG | sizeLG | 24 |
| XL | marginXL / paddingXL | sizeXL | 32 |
| XXL | marginXXL | sizeXXL | 48 |

## 控件、排版、圆角、动效

| 项 | Token | 值 |
|---|---|---|
| 控件高度 | controlHeightSM / controlHeight / controlHeightLG | 24 / 32 / 40 |
| 正文 | fontSize / lineHeight | 14px / 1.5714（22px） |
| 小号 / 大号 | fontSizeSM / fontSizeLG | 12 / 16 |
| 标题 | fontSizeHeading1–5 | 38 / 30 / 24 / 20 / 16 |
| 圆角 | borderRadiusSM / borderRadius / borderRadiusLG | 4 / 6 / 8 |
| 动效时长 | motionDurationFast / Mid / Slow | 0.1s / 0.2s / 0.3s |

## 落到项目

- 表单布局：用 CSS Grid 实现 24 栏思路（`grid-template-columns: repeat(24, minmax(0, 1fr))` 或按字段数 `repeat(auto-fill, minmax(280px, 1fr))`），间隔取 16 或 24。
- 断点以 Material 3 为准；需要对照 Ant Design 分档时，`992`、`1200` 分别靠近 `840`、`1200`，不要混用两套。
- 正文 14px、控件 32px 是中后台的通用默认值；圆角按项目设计语言或产品 Token 约定。
