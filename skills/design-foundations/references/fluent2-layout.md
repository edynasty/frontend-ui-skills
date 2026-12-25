# Microsoft Fluent 2：4px 间距体系

适用：间距命名、紧凑型生产力界面、圆角与描边、动效时长与曲线。

## 基准与全局尺寸阶梯

Fluent 2 以 **4px** 为基准单位，另提供 2px、6px、10px 等微调值。全局尺寸 Token（`size*`）：

| Token | 值 | Token | 值 |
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

## 语义间距 Token

水平与垂直分开命名（`spacingHorizontal*` / `spacingVertical*`），取值相同：

| 后缀 | 值 | 典型用途 |
|---|---|---|
| None | 0 | — |
| XXS | 2 | 极小的间隙、焦点环偏移 |
| XS | 4 | 图标与文字、紧凑行内间距 |
| SNudge | 6 | 视觉对齐微调 |
| S | 8 | 小控件内边距、相关元素间距 |
| MNudge | 10 | 视觉对齐微调 |
| M | 12 | 控件内边距、表单元素间距 |
| L | 16 | 卡片内边距、组间距 |
| XL | 20 | 较大的组间距 |
| XXL | 24 | 区块内边距 |
| XXXL | 32 | 区块之间 |

规则：先选语义 Token，再看数值；Nudge 值只用于抵消图标或字形的视觉偏差。

## 布局与断点

- 栅格由列、栏间距和边距组成，三者都是 4 的倍数，并随窗口变宽而增大。
- Fluent UI Web 响应式断点（待复核，Fluent 2 文档以设备类别描述）：small `320–479`、medium `480–639`、large `640–1023`、x-large `1024–1365`、xx-large `1366–1919`、xxx-large `≥ 1920`。推荐统一采用 Material 3 断点，此表只用于对照。

## 圆角与描边

| 圆角 Token | 值 | 描边 Token | 值 |
|---|---|---|---|
| borderRadiusNone | 0 | strokeWidthThin | 1 |
| borderRadiusSmall | 2 | strokeWidthThick | 2 |
| borderRadiusMedium | 4 | strokeWidthThicker | 3 |
| borderRadiusLarge | 6 | strokeWidthThickest | 4 |
| borderRadiusXLarge | 8 |  |  |
| borderRadiusCircular | 10000px |  |  |

## 控件尺寸

按钮与输入框：small `24px`、medium `32px`（默认）、large `40px`。

## 动效 Token

| 时长 Token | 值 | 曲线 Token | 值 |
|---|---|---|---|
| durationUltraFast | 50ms | curveDecelerateMid | `cubic-bezier(0, 0, 0, 1)` |
| durationFaster | 100ms | curveDecelerateMax | `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| durationFast | 150ms | curveAccelerateMid | `cubic-bezier(1, 0, 1, 1)` |
| durationNormal | 200ms | curveAccelerateMax | `cubic-bezier(0.9, 0.1, 1, 0.2)` |
| durationGentle | 250ms | curveEasyEase | `cubic-bezier(0.33, 0, 0.67, 1)` |
| durationSlow | 300ms | curveEasyEaseMax | `cubic-bezier(0.8, 0, 0.2, 1)` |
| durationSlower | 400ms | curveLinear | `linear` |
| durationUltraSlow | 500ms |  |  |

进场用 Decelerate，退场用 Accelerate，在屏幕内移动用 EasyEase。

## 落到项目

- 间距值与 SKILL.md 的统一阶梯一致；Fluent 的 `10px`（MNudge）只作视觉微调，不作常规间距。
- VXE、Element Plus、Ant Design 等组件库控件默认高度多为 32px，与 Fluent medium 一致；紧凑模式 24px。
