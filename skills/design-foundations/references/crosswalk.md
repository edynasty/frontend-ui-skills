# 六家规范对照表（Crosswalk）

把同一类决策在六家规范中的取值并排列出，最后一列是推荐值。空格表示该规范没有对应的公开 Token。

## 1. 间距阶梯（px）

| 统一阶梯 | Fluent 2 | Carbon | Atlassian | Ant Design | Material 3 | 推荐 |
|---|---|---|---|---|---|---|
| 2 | XXS | `$spacing-01` | `space.025` |  |  | 微调 |
| 4 | XS | `$spacing-02` | `space.050` | XXS | 4dp | ✓ |
| 6 | SNudge |  | `space.075` |  |  | 微调 |
| 8 | S | `$spacing-03` | `space.100` | XS | 8dp | ✓ |
| 12 | M | `$spacing-04` | `space.150` | SM | 12dp | ✓ |
| 16 | L | `$spacing-05` | `space.200` | 默认 | 16dp（Compact 边距） | ✓ |
| 20 | XL |  | `space.250` | MD |  | ✓ |
| 24 | XXL | `$spacing-06` | `space.300` | LG | 24dp（边距/窗格间隔） | ✓ |
| 32 | XXXL | `$spacing-07` | `space.400` | XL | 32dp | ✓ |
| 40 | size400 | `$spacing-08` | `space.500` |  |  | ✓ |
| 48 | size480 | `$spacing-09` | `space.600` | XXL |  | ✓ |
| 64 |  | `$spacing-10` | `space.800` |  |  | ✓ |
| 80 |  | `$spacing-11` | `space.1000` |  |  | ✓ |

Apple HIG 不定义间距 Token；常见实践为 8pt 网格，iOS 布局边距 16–20pt。

## 2. 断点

| Material 3（推荐标准） | Apple | Ant Design | Carbon | Atlassian | Fluent UI（对照） |
|---|---|---|---|---|---|
| Compact `< 600` | 宽度 compact | xs `< 576`、sm `≥ 576` | sm `320–671` | xxs `0`、xs `480` | small/medium `< 640` |
| Medium `600–839` | iPad 分屏等 | md `≥ 768` | md `672–1055` | sm `768` | large `640–1023` |
| Expanded `840–1199` | 宽度 regular | lg `≥ 992` | md/lg | md `1024` | x-large `1024–1365` |
| Large `1200–1599` | 宽度 regular | xl `≥ 1200` | lg `1056`、xlg `1312` | lg `1440` | xx-large `1366–1919` |
| Extra-large `≥ 1600` | 宽度 regular | xxl `≥ 1600` | max `≥ 1584` | xl `1768` | xxx-large `≥ 1920` |

## 3. 栅格与页面结构

| 规范 | 列数 | 栏间距 | 页面边距 |
|---|---|---|---|
| Material 3 | 以窗格为单位 | 窗格间隔 24 | 16 / 24 |
| Ant Design | 24 | 8n（8/16/24/32） | 设计稿常用 24 |
| Carbon | 4 / 8 / 16 | 32（wide）/ 16 / 1 | 0 / 16 / 24 |
| Atlassian | 12 | 随断点变化 | 随断点变化 |
| Fluent 2 | 随断点变化 | 4 的倍数 | 4 的倍数 |
| **推荐** | 窗格 + 内容区 24 栏思路 | 窗格 24，表单 16/24 | Compact 16，常规内容区 24 |

## 4. 点击区域与控件高度

| 规范 | 最小点击区域 | 控件高度（小/默认/大） |
|---|---|---|
| Apple | iOS 44pt，macOS 28pt | macOS 常规控件约 22pt（待复核） |
| Material 3 | 48dp | 按钮 40dp（待复核） |
| Fluent 2 | — | 24 / 32 / 40 |
| Carbon | — | 32 / 40 / 48 |
| Ant Design | — | 24 / 32 / 40 |
| WCAG 2.2 | AA 24×24，AAA 44×44 | — |
| **推荐** | 桌面 24×24，触屏 44×44 | 24 / 32 / 40（主流组件库默认 32） |

## 5. 表格行高

| Carbon | Ant Design（middle/small） | 推荐 |
|---|---|---|
| 24 / 32 / 40 / 48（默认） / 64 | 约 47 / 39（含内边距，待复核） | 紧凑 28–32 / 默认 36–40 / 宽松 48 |

## 6. 正文字号与行高

| Apple iOS / macOS | Material 3 body-medium | Fluent body1 | Carbon body-01 | Atlassian body | Ant Design | 推荐 |
|---|---|---|---|---|---|---|
| 17pt / 13pt | 14 / 20 | 14 / 20 | 14 / 20 | 14 / 20 | 14 / 22 | 14 / 1.5 |

## 7. 圆角

| Material 3 | Fluent 2 | Ant Design | Carbon | 推荐 |
|---|---|---|---|---|
| 4 / 8 / 12 / 16 / 28 / full | 2 / 4 / 6 / 8 / circular | 4 / 6 / 8 | 基本为 0 | 2 / 4 / 6 / 8 / 12 / 16 / 999 |

## 8. 动效

| 规范 | 进场曲线 | 退场曲线 | 常用时长 |
|---|---|---|---|
| Material 3 | standard `(0.2,0,0,1)` | standard-accelerate `(0.3,0,1,1)` | 50–600ms |
| Fluent 2 | DecelerateMid `(0,0,0,1)` | AccelerateMid `(1,0,1,1)` | 50–500ms |
| Carbon productive | entrance `(0,0,0.38,0.9)` | exit `(0.2,0,1,0.9)` | 70–700ms |
| Ant Design | ease-out 系列 | ease-in 系列 | 100 / 200 / 300ms |
| Apple | 系统弹簧动画 | — | 遵守减少动态效果 |

## 9. 项目壳层契约与统一阶梯的关系

已有产品壳层通常有一组固定契约尺寸（如顶栏高度、侧栏宽度、页签栏高度、滚动条宽度）。它们用于保持与既有壳层和上游一致，即使不在统一阶梯中也不要随意改动。统一阶梯主要约束**页面内容区**（卡片内部、表单、列表、详情、空态）。
