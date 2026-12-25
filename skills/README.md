# 前端 UI 与通用工程 Skills 索引

本目录存放 `frontend-ui-skills` 仓库收拢的 20 个跨项目通用 Agent Skills，按用途分为 3 大类，兼容 macOS 与 Linux ARM64/x86_64。

## 一、前端 UI 与桌面设计（14 个）

### 总入口

| Skill | 来源 | 简介 |
|---|---|---|
| [`ui-design`](ui-design/SKILL.md) | 自建 · 6.0 | UI 总入口：保持、精修、改版、新建、探索和评审。已有产品优先复用；独立原型可选 5 种起点、10 种外观和 40 份样张。含中文文案、字体隐私、截图与滚动覆盖检查。 |
| [`interaction-design`](interaction-design/SKILL.md) | 自建 | 复杂表单、异步竞态、防重提交、批量操作、错误恢复与焦点。 |
| [`design-system`](design-system/SKILL.md) | 自建 | 从已有产品提取语义令牌、主题和组件变体，验证跨页面迁移。 |
| [`data-visualization`](data-visualization/SKILL.md) | 自建 | 图表选型、指标口径、数据比较、无障碍替代。 |
| [`frontend-performance`](frontend-performance/SKILL.md) | 自建 | 从首屏、交互和帧耗时定位瓶颈，控制变量验证收益。 |

### 规范与风格

| Skill | 来源 | 简介 |
|---|---|---|
| [`design-foundations`](design-foundations/SKILL.md) | 自建 | Apple HIG、Material 3、Fluent 2、Carbon、Atlassian、Ant Design 六家官方规范的数值对照（间距阶梯、断点、点击区域、控件密度、字号圆角）。只用来查数值和核对，不决定风格。 |
| [`desktop-principles`](desktop-principles/SKILL.md) | 开源 · `AThevon/genjutsu` | 桌面端 UX 原则（悬停状态、指针精度、快捷键、右键菜单、焦点管理、多窗口）。 |
| [`macos-design-guidelines`](macos-design-guidelines/SKILL.md) | 开源 · `ehmo/platform-design-skills` | macOS 人机界面指南，用于 SwiftUI/AppKit 应用的菜单栏、工具栏、窗口管理与快捷键。 |
| [`native-feel-cross-platform-desktop`](native-feel-cross-platform-desktop/SKILL.md) | 开源 · `yetone/native-feel-skill` | 原生质感跨平台桌面应用架构与避坑指南（启动速度、原生窗口、输入与材质）。 |

### 设计、动效与评审

| Skill | 来源 | 简介 |
|---|---|---|
| [`impeccable`](impeccable/SKILL.md) | 开源 · `pbakaus/impeccable` (`v4.13.20`) | 点名使用的设计评审流程（`critique`、`audit`、`polish` 等子命令与 `detect` 自动检测器）。新建和改版页面从 `ui-design` 开始。 |
| [`frontend-design`](frontend-design/SKILL.md) | 开源 · `anthropics/skills` | 展示页的视觉创意短文，点名时使用。 |
| [`ui-ux-pro-max`](ui-ux-pro-max/SKILL.md) | 开源 · `nextlevelbuilder/ui-ux-pro-max-skill` | 离线可检索 UI/UX 参考库，只用来查具体条目（图表类型、字体搭配、技术栈准则），不采用它推荐的整套设计。 |
| [`ui-animation`](ui-animation/SKILL.md) | 开源 · `mblode/agent-skills` | UI 动效设计、实现、评审与录制曲线拟合（弹簧、手势、滚动、过渡配方及界面音效）。 |

### 浏览器验收

| Skill | 来源 | 简介 |
|---|---|---|
| [`ui-verification`](ui-verification/SKILL.md) | 开源 · `mblode/agent-skills` | 真实浏览器探针实测（可访问性、焦点、点击区域、布局偏移、视口压力、主题矩阵、故障注入与探索式测试）。 |

## 二、接口、测试与跨平台开发（4 个）

| Skill | 来源 | 简介 |
|---|---|---|
| [`go-best-practices`](go-best-practices/SKILL.md) | 本地定制 | Go（1.24–1.27+）工程实践（包架构、增量构建、缓存与 worktree 磁盘治理、并发/错误惯用法、CI 门禁与容器化）。 |
| [`wails`](wails/SKILL.md) | 开源 · `spf13/go-skills` | Wails v2/v3 Go 桌面应用开发、调试与 Go-前端绑定。 |
| [`api-design`](api-design/SKILL.md) | 自建 | HTTP 接口版本、错误契约、幂等和并发修改。 |
| [`testing-strategy`](testing-strategy/SKILL.md) | 自建 | 按风险选测试层级与最小回归范围，不强制跑全套。 |

## 三、Skill 发现与维护（2 个）

| Skill | 来源 | 简介 |
|---|---|---|
| [`find-skills`](find-skills/SKILL.md) | 开源 · `vercel-labs/skills` | 按需求检索并安装外部开源 Agent Skills。 |
| [`skills-doctor`](skills-doctor/SKILL.md) | 自建 | 运行 `skills-doctor` 做本地只读体检；`--root <dir>` 支持独立校验；`--json` 看详细风险、依赖及用例数；`--compare` 在本地对比上游差异。 |

## 维护与优先级说明

- **来源与版本记录**：本地版本与定制记录在仓库根目录 [`ui-skills-provenance.json`](../ui-skills-provenance.json)，CLI 安装来源在 [`.skill-lock.json`](../.skill-lock.json)。定制项保留上游基线与本地版本，升级时三方比较并保留定制，不做整目录覆盖。
- **软链共享**：推荐通过仓库根目录的 `./scripts/install.sh` 将本目录技能软链到 `~/.agents/skills/<name>`，并在 `~/.claude/skills/<name>` 与 `~/.codex/skills/<name>` 建立指向 `../../.agents/skills/<name>` 的相对软链（不软链本 `README.md`，避免干扰用户目录中并存的其他技能）。
- **覆盖优先级**：进入具体项目后，若项目内存在同名 `.agents/skills/<name>`，以项目版为准。
