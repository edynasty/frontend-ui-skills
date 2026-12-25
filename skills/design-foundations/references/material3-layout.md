# Google Material Design 3：自适应布局

适用：响应式页面结构、多窗格、导航形态随宽度切换、动效与形状 Token。

## 窗口宽度类别（Window size classes）

| 类别 | 宽度 | 典型设备 | 边距 | 窗格 | 推荐导航 |
|---|---|---|---|---|---|
| Compact | `< 600dp` | 手机竖屏 | 16dp | 1 | 底部导航栏、模态抽屉 |
| Medium | `600–839dp` | 平板竖屏、折叠屏展开竖屏 | 24dp | 1（推荐），可 2 | 导航栏（rail） |
| Expanded | `840–1199dp` | 平板横屏、小桌面窗口 | 24dp | 1–2 | 导航栏或抽屉 |
| Large | `1200–1599dp` | 桌面 | 24dp | 1–2 | 常驻抽屉或展开的导航栏 |
| Extra-large | `≥ 1600dp` | 超宽显示器 | 24dp | 1–3 | 常驻抽屉 |

高度类别：Compact `< 480dp`、Medium `480–899dp`、Expanded `≥ 900dp`。横屏手机是"宽度 Medium + 高度 Compact"，需要特别检查固定头部和底部操作区。

Web 上 `dp` 按 CSS `px` 使用。

## 页面结构元素

- **边距（margin）**：内容与窗口左右边缘的距离。Compact 16，其余 24。
- **窗格（pane）**：承载一组内容的容器。窗格分固定宽度和弹性宽度；常见固定窗格宽度 `360dp`（Expanded）/ `412dp`（Large 及以上）（待复核）。
- **间隔（spacer）**：相邻窗格之间的距离，固定 `24dp`；可拖拽调整宽度的窗格把拖拽手柄放在间隔中。
- **列（column）**：窗格内部仍可以用列来组织内容，但窗格才是主要的布局单位。

## 规范布局（Canonical layouts）

| 布局 | 适合 | Compact | Medium+ |
|---|---|---|---|
| 列表-详情（list-detail） | 客户列表 + 计划详情、任务列表 + 任务详情 | 列表与详情分两屏 | 左列表、右详情并排 |
| 辅助窗格（supporting pane） | 主编辑区 + 属性/AI 分析侧栏 | 辅助内容放底部面板 | 右侧固定辅助窗格 |
| 信息流（feed） | 卡片概览、仪表盘 | 单列 | 多列网格，列数随宽度增加 |

业务系统中"左侧树/列表 + 右侧明细表"、"主编辑区 + AI/属性侧栏"都属于前两种。

## 间距与尺寸

- 基线网格 `4dp`，大多数组件尺寸与间距按 `8dp` 递增，图标、排版等细节用 `4dp`。
- 最小点击区域 `48×48dp`；可视元素可以更小，但点击区域要补足。

## 形状 Token（圆角）

| Token | 值 |
|---|---|
| none | 0 |
| extra-small | 4dp |
| small | 8dp |
| medium | 12dp |
| large | 16dp |
| extra-large | 28dp |
| full | 50%（胶囊/圆形） |

## 动效 Token

| 缓动 | 值 | 用途 |
|---|---|---|
| standard | `cubic-bezier(0.2, 0, 0, 1)` | 在屏幕内移动、状态变化 |
| standard-accelerate | `cubic-bezier(0.3, 0, 1, 1)` | 退出屏幕 |
| standard-decelerate | `cubic-bezier(0, 0, 0, 1)` | 进入屏幕 |
| emphasized-decelerate | `cubic-bezier(0.05, 0.7, 0.1, 1)` | 强调型进场 |
| emphasized-accelerate | `cubic-bezier(0.3, 0, 0.8, 0.15)` | 强调型退场 |

| 时长 | 值 |
|---|---|
| short1–4 | 50 / 100 / 150 / 200ms |
| medium1–4 | 250 / 300 / 350 / 400ms |
| long1–4 | 450 / 500 / 550 / 600ms |
| extra-long1–4 | 700 / 800 / 900 / 1000ms |

小组件用 short，抽屉/弹窗等大面积用 medium，页面级转场用 long。

## 落到项目

- 断点直接用本表的宽度类别（见 SKILL.md 第 3 条）。
- 壳层：Compact 隐藏侧栏改为抽屉；Medium/Expanded 默认收起为图标侧栏；Large 以上常驻展开。
- 列表-详情页：窗格间隔 24px；Compact 下改为两级页面或抽屉，不要把两个窗格挤成两列。
