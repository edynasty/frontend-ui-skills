# frontend-ui-skills

跨项目通用的前端 UI 设计、交互、浏览器验收与通用工程 Agent Skills 工具包（共 20 项技能），不绑定特定前端框架或业务项目，支持 macOS 与 Linux（ARM64 / x86_64）。

详细技能清单与分类说明见 [skills/README.md](skills/README.md)。

## 包含范围

- **前端 UI 与桌面设计（14 个）**：`ui-design`（6.0 总入口）、`interaction-design`、`design-system`、`data-visualization`、`frontend-performance`、`design-foundations`、`desktop-principles`、`macos-design-guidelines`、`native-feel-cross-platform-desktop`、`impeccable`、`frontend-design`、`ui-ux-pro-max`、`ui-animation`、`ui-verification`
- **接口、测试与跨平台开发（4 个）**：`go-best-practices`、`wails`、`api-design`、`testing-strategy`
- **Skill 发现与维护（2 个）**：`find-skills`、`skills-doctor`

## 快速安装

```bash
git clone https://github.com/edynasty/frontend-ui-skills.git
cd frontend-ui-skills

# 预览将创建的软链与冲突（不写入）
./scripts/install.sh --dry-run

# 安装（遇到已有同名目录或不同软链时默认报错保护，不会删除任何文件）
./scripts/install.sh

# 若需替换已有旧版本目录，先自动备份到 ~/.agents/.backup-frontend-ui-skills-<时间戳>/
./scripts/install.sh --replace
```

其他选项：

- `--no-bin`：不创建 `~/.local/bin/skills-doctor` 软链
- `--uninstall`：仅移除指向本仓库 `skills/` 的软链，不触碰其他技能

安装脚本只管理本仓库包含的 20 个技能，不会修改或删除 `~/.agents/skills`、`~/.claude/skills`、`~/.codex/skills` 中并存的其他技能，也不会将 `skills/README.md` 软链进 `~/.agents/skills`。

## 多端发现兼容

| 路径 | 目标工具 | 链接方式 |
|---|---|---|
| `~/.agents/skills/<name>` | Antigravity、`omp` 等通用 Agent | 指向 `<repo>/skills/<name>` |
| `~/.claude/skills/<name>` | Claude Code | 相对软链 `../../.agents/skills/<name>` |
| `~/.codex/skills/<name>` | Codex | 相对软链 `../../.agents/skills/<name>` |
| `~/.local/bin/skills-doctor` | 终端体检 CLI | 相对软链 `../../.agents/skills/skills-doctor/scripts/doctor.py` |

## 体检与回归验证

依赖：Python 3.9+（`skills-doctor` 需要 PyYAML）、Node.js 22+（`ui-design` 脚本）。

```bash
# 对已安装软链执行体检（校验入口、索引、相对软链与版本一致性）
skills-doctor

# 独立校验仓库内技能目录（不检查主机软链）
python3 skills/skills-doctor/scripts/doctor.py --root skills

# 独立校验用户目录中所有已安装技能
skills-doctor --root ~/.agents/skills

# 运行自动化行为回归
PYTHONDONTWRITEBYTECODE=1 python3 skills/skills-doctor/scripts/regression.py
```

### 无头 Linux（ARM64 / x86_64）说明

- `skills-doctor` 提示 `ui-design: 当前环境未找到 Chrome/CHROME_PATH` 属于预期提醒，不影响退出码 `0`。
- `regression.py` 在未安装 Python Playwright 或 Chrome/Chromium 时会自动跳过浏览器用例，仍完整运行本地保护与边界回归。
- 如需在无头 Linux 上启用 `ui-design/scripts/look.mjs` 和浏览器回归，请自行安装 Chromium/Chrome 与 Python Playwright，并按需设置 `CHROME_PATH`。

## 许可证与署名

- 本仓库自建技能与工具脚本采用 [MIT License](LICENSE)。
- 收录的第三方开源技能及 `ui-design` 内置资源保留各自原始许可，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 与 [skills/ui-design/references/sources.md](skills/ui-design/references/sources.md)。
