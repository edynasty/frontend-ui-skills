---
name: skills-doctor
description: 只读检查本机全局 Skills 的入口、依赖、相似触发、规则冲突、脚本风险及本地定制与上游差异，也可编排维护后的回归。用于技能体检或升级评估，不用于业务项目检查、搜索安装或自动更新。
metadata:
  version: "1.0.0"
---

# 检查本机 Skills

默认从安装目录定位，不从工作区猜路径。使用 `skills-doctor`（或 `python3 ~/.agents/skills/skills-doctor/scripts/doctor.py`，需 PyYAML）。`skills-doctor --root <skills-dir>` 可做独立离线校验，不检查主机软链。默认不联网、不执行被扫描脚本、不写入目录。`--json` 保留详细条目，普通输出优先报告问题。退出 1 表示结构错误，2 表示命令或环境不可用；提示不是已确认的缺陷。

- 核对入口、索引、相对引用、托管副本、已声明依赖和版本。检查名称、描述相似度和已知规则冲突，不对自然语言做“无冲突”保证。脚本风险为人工复核索引，不输出源行内容。缺可选依赖只影响对应功能，不自行安装。
- 运行 `skills-doctor --compare <技能名> <本地新版目录> --base <本地原版目录> --json`。两个目录都指向含 SKILL.md 的单个技能，不是仓库根。没有旧版时省去 `--base`，只能确认差异，不能推断修改归属。只读本地文件，结果不代表已检查线上最新版本。
- 升级先辨别管理方。工具托管目录走原安装器，外部软链回真源；本地定制检查 `~/.agents/ui-skills-provenance.json` 和 `~/.agents/.skill-lock.json` 的来源和版本。基线、本地、新版三方比较，保留本地变化和许可；冲突逐项决策，不直接覆盖。只请求评估时不更新。实际改动遵循备份门禁，验证后再更新本地版本记录，不伪造上游 commit。
- `skills-doctor --cases ui-design --json` 列出场景与断言。转交独立上下文时只给 prompt、必要文件和被测技能，不给答案；仅在隔离环境执行，逐条对照可观察结果。列出场景、校验格式不是执行通过。`--cases` 可查看其他带 evals 的技能。
- 改动本机脚本后，在确认来源可信后单独执行 `python3 ~/.agents/skills/skills-doctor/scripts/regression.py`。它会在临时目录实际生成原型、用本机 Chrome 做交互检查，并用隔离夹具测试保护边界；不拿业务仓库、用户会话或线上数据做样本。需 Python Playwright、Node 22+、本机 Chrome 及 Git（缺少 Playwright 或 Chrome 时会自动跳过浏览器用例）。只读体检本身不执行回归脚本。
