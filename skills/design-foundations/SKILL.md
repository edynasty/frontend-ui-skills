---
name: design-foundations
description: 六家官方设计规范（Apple HIG、Material 3、Fluent 2、Carbon、Atlassian、Ant Design）的数值对照：间距、栅格、断点、点击区域、控件密度、字号、圆角、动效时长。需要查某家规范的具体数值，或核对现有界面是否合规时使用。新建或改版页面先用 ui-design。
metadata:
  version: "1.1.0"
  verified: "2026-12-24"
---

# Design Foundations：六家官方设计规范的统一标准

大厂界面的"高级感"大多来自可量化的约束：统一基准单位、有限的间距阶梯、明确的断点、足够的点击区域和稳定的排版层级。本 Skill 把六家公开规范拆成可直接落到代码的规则，并给出它们的交集。

- **负责：** 空间系统（基准单位、间距阶梯、内外间距关系）、栅格与断点、页面结构（边距/栏间距/窗格）、点击区域、控件与表格密度、字号阶梯、圆角和动效时长的参考基线。
- **不负责：** 视觉风格、配色和品牌方向（交给 `ui-design`）；项目自身的色值、壳层和动效实现（交给项目自身的设计系统与 Token 规范）；动效编排细节（交给 `ui-animation`）；浏览器实测（交给 `ui-verification`）。

## 优先级

发生冲突时按以下顺序取值，越靠前越权威：

1. 当前项目已落地的 Token 与组件（项目的 tokens/theme 文件、`DESIGN.md`、`AGENTS.md` 中的 UI 约定）。
2. 项目级设计系统或领域设计语言 Skill（若当前仓库存在）。
3. 本文件的「统一标准」。
4. 单一厂商规范（references 下各文件）。只有统一标准没有覆盖时才直接引用某一家的值，并在交付说明里写明出处。

## 统一标准（六家交集）

### 1. 基准单位：4px 为最小单位，8px 为节奏

六家全部落在 4/8 体系上：Fluent 以 4px 为基准；Material 以 4dp 为基线、组件多按 8dp 对齐；Atlassian 和 Ant Design 以 8px 为基准；Carbon 使用 2/4/8 组合；Apple 平台常见实践也是 8pt 网格。

**统一间距阶梯（CSS Token / px）：**

| 层级 | Token 与取值 | 用途 |
|---|---|---|
| 微距 | `--space-2` (`2px`) · `--space-4` (`4px`) · `--space-6` (`6px`) · `--space-8` (`8px`) | 图标与文字、徽标偏移、紧凑组件内部；`2px`、`6px` 用于微调对齐 |
| 组件 | `--space-12` (`12px`) · `--space-16` (`16px`) · `--space-20` (`20px`) · `--space-24` (`24px`) | 控件之间、卡片内边距、表单行距、工具栏内部 |
| 布局 | `--space-32` (`32px`) · `--space-40` (`40px`) · `--space-48` (`48px`) · `--space-64` (`64px`) · `--space-80` (`80px`) | 区块之间、页面分区、空态留白 |

- 这组值同时存在于 Fluent、Carbon、Atlassian、Ant Design 的 Token 中，优先直接引用 `var(--space-*)`。
- 阶梯外的数值不用于 `margin`、`padding`、`gap`、`inset`；`1px` 仅用于描边，第三方组件内部对齐统一走 Flex/Grid 对齐。

### 2. 内近外远（Proximity）

- 同组元素之间的间距 **小于** 组与组之间的间距；组间距至少为组内间距的 **1.5–2 倍**（如组内 8 → 组间 16；组内 12 → 组间 24）。
- 卡片或容器的内边距 **不小于** 其中子元素之间的间距。
- 同一层级的相同关系，全页使用同一个间距值；不要靠肉眼逐个微调。
- 标签与它描述的控件距离要小于标签与上一个控件的距离。

### 3. 断点与窗口类别

采用 Material 3 的窗口宽度类别作为默认标准断点，它与 Apple 的 compact/regular、Ant Design 和 Carbon 的分档都能对应（对照见 [references/crosswalk.md](references/crosswalk.md)）：

| 类别 | 宽度 | 页面边距 | 导航形态 | 窗格 |
|---|---|---|---|---|
| Compact | `< 600px` | 16 | 抽屉 / 底部导航 | 1 |
| Medium | `600–839px` | 24 | 收起的图标侧栏 | 1（可选 2） |
| Expanded | `840–1199px` | 24 | 图标侧栏或可收展侧栏 | 1–2 |
| Large | `1200–1599px` | 24 | 常驻侧栏 | 2 |
| Extra-large | `≥ 1600px` | 24 | 常驻侧栏 | 2–3，或限制内容最大宽度 |

以下是建议起点，非硬性合规线。已有断点和容器规则优先。根据最小可读宽度、文案和相邻操作决定何时换行、收起次要栏或切换列表/详情；不能只按设备品牌或只看窗口宽度。
- 存量项目不顺手重排无关断点。优先让组件随可用空间重排；表格保持关键列、行名和可发现的局部滚动，避免整页横滚。折叠前后保持选择、输入和返回路径。
- 测受影响断点前后各 1px、最窄目标、平板分屏和宽屏。手机可从 320 / 375 开始；覆盖长文本、字号放大、横屏、安全区与软键盘遮挡。触摸设备还要在宽屏测粗指针。

### 4. 点击区域

| 场景 | 最小可点击区域 | 依据 |
|---|---|---|
| 桌面指针（鼠标/触控板） | `24×24px`，常规控件高度 `32px` | WCAG 2.2 SC 2.5.8（AA）、Fluent/Ant Design 默认控件高度 |
| 触屏 Web / 移动端 | `44×44px`（Material 为 `48×48dp`） | Apple HIG、WCAG 2.5.5（AAA）、Material |
| iOS 原生 | `44×44pt`（最小 `28×28pt`） | Apple HIG |
| macOS 原生 | `28×28pt`（最小 `20×20pt`） | Apple HIG |

图标按钮的可视尺寸可以更小，但要用 padding 或伪元素把点击区域补足；相邻点击目标之间至少留 `8px`。

### 5. 控件与表格密度

| 档位 | 控件高度 | 表格行高 | 依据 |
|---|---|---|---|
| 紧凑 | `24px` | `28–32px` | Ant Design small、Fluent small、Carbon sm 行 |
| 默认 | `32px` | `36–40px` | Ant Design / Fluent medium、Carbon md 行 |
| 宽松 | `40px` | `48px` | Ant Design large、Carbon lg 字段 |

项目已有表格密度规范时沿用项目规范，不要另起一套。

### 6. 字号与行高

- 业务界面正文基准 **14px**（`--text-base`），行高 **1.5**（`--leading-normal`）。Ant Design、Fluent、Carbon、Atlassian 的正文都是 14px。
- 工具页字号阶梯只取（展示页的大标题按 `ui-design` 选定的风格，不受此限）：`--text-xs` (`12px`)、`--text-base` (`14px`)、`--text-md` (`16px`)、`--text-lg` (`20px`)、`--text-xl` (`24px`)、`--text-2xl` (`28px`)、`--text-3xl` (`32px`)；展示型首屏可到 `38px`、`48px`。
- 中文标题与正文 `letter-spacing: 0`，禁止负字距；金额、工时、指标与表格数字列开启 `font-variant-numeric: tabular-nums` 并右对齐。
- 中文界面最小字号 `12px`，次要信息用颜色或字重区分，不再缩小字号。
- 段落宽度控制在 `60–80` 个字符（中文约 `35–45` 个汉字）；宽屏下限制正文容器最大宽度，或改用多窗格。
- Apple 原生参考：iOS 正文 17pt、macOS 正文 13pt（Dynamic Type 默认档）。

### 7. 圆角与层级

- 圆角取同一阶梯：`2` `4` `6` `8` `12` `16`；按尺寸递进，越大的容器圆角越大，嵌套时内层圆角 = 外层圆角 − 间距。
- 层级优先用色阶区分（背景 → 卡片 → 浮层），阴影只用于真正浮起的元素（下拉、弹窗、拖拽中）。

### 8. 动效时长与缓动

- 小元素（悬停、勾选）`100–150ms`，中等（下拉、提示）`150–250ms`，大面积（抽屉、弹窗、页面）`180–240ms`；退场比进场快约三分之一。
- 进场用减速曲线，退场用加速曲线。Material 3 的 standard 曲线 `cubic-bezier(0.2, 0, 0, 1)` 适合作为通用减速默认曲线。
- 必须支持 `prefers-reduced-motion: reduce`。

## 工作流程

1. **定窗口类别**：确定页面主要运行的宽度类别和需要兼容的类别。
2. **定结构**：按类别选择导航形态、窗格数量、页面边距和窗格间隔。
3. **排间距**：先给每种关系定层级（微距/组件/布局），再从阶梯中取值，同一关系全页统一。
4. **查密度和点击区域**：控件高度、表格行高与点击区域符合第 4、5 条。
5. **查排版**：字号只取阶梯值，行高与段落宽度达标。
6. **实测**：用 `ui-verification` 的 viewport-stress 和 target-size 探针按风险选视口，实测有效命中区域。44×44 是触屏产品基线，不是 WCAG AA 的统一阈值。

## 快速自检

```bash
# SRC 指向前端源码目录，例如 SRC=apps/web/src
# 阶梯外的间距值（排除 1px 描边，结果需人工判断）
rg -n --glob '*.{vue,css,scss}' \
  -e '(margin|padding|gap|inset|top|right|bottom|left)[a-z-]*\s*:\s*[^;]*\b(5|7|9|10|11|13|14|15|18|22|26|30)px' \
  "${SRC:-src}"

# 非标准断点
rg -n --glob '*.{vue,css,scss}' -e '@media[^{]*\((max|min)-width:\s*[0-9]+px' "${SRC:-src}" \
  | rg -v -e '(599|600|839|840|1199|1200|1599|1600)px'
```

## 参考文件

| 文件 | 何时读 |
|---|---|
| [references/crosswalk.md](references/crosswalk.md) | 需要并排对比六家的间距、断点、密度、字号、圆角、动效，或要把某家的值换算到当前项目 |
| [references/apple-hig.md](references/apple-hig.md) | iOS 原生应用、macOS 风格桌面体验、Dynamic Type、安全区 |
| [references/material3-layout.md](references/material3-layout.md) | 响应式页面结构、窗格、规范布局（列表-详情、辅助窗格、信息流）、动效 Token |
| [references/fluent2-layout.md](references/fluent2-layout.md) | 4px 间距体系、语义间距 Token、圆角与描边、动效时长 |
| [references/carbon-spacing-grid.md](references/carbon-spacing-grid.md) | 2px–160px 间距 Token、2x Grid、表格行高与字段高度 |
| [references/atlassian-spacing.md](references/atlassian-spacing.md) | 间距 Token 命名、何时用小/中/大间距、负间距 |
| [references/antd-layout.md](references/antd-layout.md) | 24 栏栅格、栅格间隔、断点、尺寸/外边距/内边距 Token、控件高度 |
| [references/sources.md](references/sources.md) | 官方链接、核对日期、如何复核 |
