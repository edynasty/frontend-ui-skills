# Apple Human Interface Guidelines

适用：iOS 原生应用（SwiftUI/UIKit）、需要"像 Mac 原生"的桌面 Web 交互、Dynamic Type 与无障碍。macOS 原生应用的菜单栏、工具栏、多窗口细节见用户级 Skill `macos-design-guidelines`；桌面通用交互见 `desktop-principles`。

## 设计原则

- 当前 HIG 以 **层级（Hierarchy）、和谐（Harmony）、一致（Consistency）** 组织设计原则：控件和界面元素要突出内容而不是抢占内容；与设备硬件和系统形态协调；在不同窗口尺寸和显示环境下保持一致。
- 2025 年起系统界面引入 Liquid Glass 材质。Web 项目不模仿该材质；只借用"内容优先、控件后退"的层级思路。

## 布局

- **安全区（safe area）**：内容和可交互元素放在安全区内，背景可以延伸到边缘。Web 端对应 `env(safe-area-inset-*)`。
- **布局边距**：iOS 常见左右边距 `16pt`（紧凑宽度）到 `20pt`（常规宽度）；SwiftUI 默认 `padding()` 为 `16pt`。
- **可读宽度**：长文本使用系统的 readable content guide，避免宽屏上一行过长。
- **尺寸类别**：宽高各分 `compact` / `regular`。iPhone 竖屏宽度为 compact，iPad 全屏宽度为 regular。界面在尺寸类别变化时调整结构（单栏 ↔ 分栏），而不是简单拉伸。
- **对齐与分组**：用留白、对齐和分隔来分组，不靠堆叠边框；相关元素靠近，无关元素拉开。
- **间距网格**：HIG 没有强制某个网格，Apple 平台的常见实践是 8pt 网格，紧凑处用 4pt。

## 点击区域

| 平台 | 默认 | 最小 |
|---|---|---|
| iOS / iPadOS | 44×44 pt | 28×28 pt |
| macOS | 28×28 pt | 20×20 pt |
| visionOS | 60×60 pt | 28×28 pt（待复核） |
| watchOS | 44×44 pt | 28×28 pt（待复核） |
| tvOS | 66×66 pt | 56×56 pt（待复核） |

视觉上较小的图标按钮，也要把可点击区域扩展到默认值。

## 排版（Dynamic Type 默认档 "Large"）

| 样式 | iOS（pt） | macOS（pt） |
|---|---|---|
| Large Title | 34 | 26 |
| Title 1 | 28 | 22 |
| Title 2 | 22 | 17 |
| Title 3 | 20 | 15 |
| Headline | 17（Semibold） | 13（Bold） |
| Body | 17 | 13 |
| Callout | 16 | 12 |
| Subheadline | 15 | 11 |
| Footnote | 13 | 10 |
| Caption 1 | 12 | 10 |
| Caption 2 | 11 | 10 |

- iOS 端使用文字样式（`.font(.body)` 等）以支持 Dynamic Type，不写死字号。
- 最小可读字号：iOS 11pt、macOS 10pt。中文正文建议不低于 iOS 15pt / Web 12px。

## 颜色与材质

- 使用语义色（`label`、`secondaryLabel`、`systemBackground` 等），自动适配浅色/深色和高对比度。
- 对比度至少 4.5:1（正文）/ 3:1（大字号与图形）。

## 动效

- 动效要有目的：表达状态变化、空间关系和反馈，避免装饰性循环动画。
- 遵守系统"减少动态效果"设置：关闭位移和缩放，用淡入淡出或直接切换代替。Web 对应 `prefers-reduced-motion: reduce`。
- 动效可中断，用户操作不必等待动画结束。

## 落到项目

- iOS：SwiftUI 优先使用系统组件、语义色和文字样式；自定义控件保证 44pt 点击区域；适配 compact/regular 尺寸类别。
- Web：借用安全区、可读宽度、减少动态效果和点击区域规则；间距与字号仍按 SKILL.md 的统一阶梯（Web 正文 14px，而不是 iOS 的 17pt）。
