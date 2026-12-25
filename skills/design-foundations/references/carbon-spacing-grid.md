# IBM Carbon：2px–160px 间距与 2x Grid

适用：数据密集型企业界面、表格行高、字段高度、栅格。

## 间距 Token

| Token | rem | px | 常见用途 |
|---|---|---|---|
| `$spacing-01` | 0.125 | 2 | 极小间隙 |
| `$spacing-02` | 0.25 | 4 | 图标与文字 |
| `$spacing-03` | 0.5 | 8 | 紧凑组件内部 |
| `$spacing-04` | 0.75 | 12 | 控件之间 |
| `$spacing-05` | 1 | 16 | 卡片内边距、常规组件间距 |
| `$spacing-06` | 1.5 | 24 | 组之间 |
| `$spacing-07` | 2 | 32 | 区块内 |
| `$spacing-08` | 2.5 | 40 | 区块之间 |
| `$spacing-09` | 3 | 48 | 较大区块 |
| `$spacing-10` | 4 | 64 | 页面分区 |
| `$spacing-11` | 5 | 80 | 页面分区 |
| `$spacing-12` | 6 | 96 | 大留白 |
| `$spacing-13` | 10 | 160 | 首屏/展示页大留白 |

`01–05` 多用于组件内部和组件之间，`06` 以上用于布局。Carbon 的 "mini unit" 是 `8px`，栅格与尺寸大多是它的倍数。

## 2x Grid

| 断点 | 宽度 | 列数 | 页面边距 |
|---|---|---|---|
| sm | `320–671px` | 4 | 0（列自带 16px 内边距） |
| md | `672–1055px` | 8 | 16px |
| lg | `1056–1311px` | 16 | 16px |
| xlg | `1312–1583px` | 16 | 16px |
| max | `≥ 1584px` | 16 | 24px |

- 栏间距（gutter）模式：wide `32px`（每列左右各 16px，默认）、narrow `16px`、condensed `1px`（紧贴的卡片/图块）。
- "2x" 指布局尺寸成倍关系：元素宽度、间距倾向于 2 的倍数，便于对齐。

## 字段与表格密度

| 元素 | sm | md | lg |
|---|---|---|---|
| 输入框/下拉高度 | 32px | 40px（默认） | 48px |

| 表格行尺寸 | 行高 |
|---|---|
| xs | 24px |
| sm | 32px |
| md | 40px |
| lg（默认） | 48px |
| xl | 64px |

## 排版（IBM Plex，正文 14px）

| Token | 字号 / 行高 |
|---|---|
| label-01 / helper-text-01 | 12 / 16 |
| body-compact-01 | 14 / 18 |
| body-01 | 14 / 20 |
| body-compact-02 / body-02 | 16 / 22（compact）/ 24 |
| heading-01 | 14 / 18（Semibold） |
| heading-02 | 16 / 24（Semibold） |
| heading-03 | 20 / 28 |
| heading-04 | 28 / 36 |
| heading-05 | 32 / 40 |

## 动效

| 时长 Token | 值 | 用途 |
|---|---|---|
| fast-01 | 70ms | 微交互（按钮、开关） |
| fast-02 | 110ms | 微交互、小元素淡入 |
| moderate-01 | 150ms | 小元素展开 |
| moderate-02 | 240ms | 中等元素展开、提示 |
| slow-01 | 400ms | 大元素展开、弹窗 |
| slow-02 | 700ms | 背景/大面积变化 |

| 曲线 | productive（功能型） | expressive（表现型） |
|---|---|---|
| standard | `cubic-bezier(0.2, 0, 0.38, 0.9)` | `cubic-bezier(0.4, 0.14, 0.3, 1)` |
| entrance | `cubic-bezier(0, 0, 0.38, 0.9)` | `cubic-bezier(0, 0, 0.3, 1)` |
| exit | `cubic-bezier(0.2, 0, 1, 0.9)` | `cubic-bezier(0.4, 0.14, 1, 1)` |

业务操作界面用 productive，只有引导、强调时刻才用 expressive。

## 落到项目

- 间距阶梯与 Carbon `01–11` 一一对应（缺 `96`、`160`，后台页面基本不用）。
- Carbon 默认表格行 48px，偏宽松；项目有密度规范时沿用项目规范。
- 圆角：Carbon 基本直角；其他项目圆角按项目设计语言。
