# 评审输出格式（Output adapters）

本文件是评审发现（finding）结构、三项计数与发布结论的唯一定义。`ui-verification/references/evidence-output.md` 只在此基础上追加 `session`、`verification`、`clearedBy` 等字段，不重新定义这里的字段。

## 文档结构

```json
{
  "audit": {
    "scope": ["src/views/TasksView.vue", "/tasks"],
    "mode": "audit",
    "skills": ["ui-design", "design-system", "design-foundations", "impeccable"],
    "ranAt": "2026-12-24T14:00:00+08:00"
  },
  "findings": [],
  "consideredAndRejected": [],
  "counts": { "fail": 0, "pass": 0, "unknown": 0 },
  "verdict": "SHIP"
}
```

## 发现（finding）

```json
{
  "id": "F-001",
  "rule": "foundations:spacing-ladder",
  "tier": "P2",
  "status": "fail",
  "title": "同一工具栏按钮间距偏离已约定的 12px",
  "where": [
    { "file": "src/views/TasksView.vue", "line": 412 },
    { "route": "/tasks", "selector": ".toolbar" }
  ],
  "observed": "gap: 10px",
  "expected": "gap: 8px 或 12px（组件级间距）",
  "fix": "引用该工具栏已有间距令牌，与同页筛选区一致",
  "applied": false
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 本次评审内唯一，`F-001` 起递增 |
| `rule` | 是 | 规则 id。优先使用 `ui-verification/references/rule-coverage.md` 中的 id；否则用来源前缀：`foundations:`、`design-system:`、`impeccable:`、`axe:`、`runtime:`、`explore:` |
| `tier` | `status` 为 `fail` 时 | `P0`–`P3`，见 [ship-readiness.md](ship-readiness.md) |
| `status` | 是 | `fail`、`pass`、`unknown`（无法判断，必须写明原因，不能当作通过） |
| `title` | 是 | 一句话说明问题 |
| `where` | 是 | 源码位置（文件 + 行）和/或运行时位置（路由 + 选择器） |
| `observed` | `fail` 时 | 实际情况；有浏览器测量时用测量值替换静态推断 |
| `expected` | 有阈值时 | 规则要求 |
| `fix` | `fail` 时 | 具体修改建议 |
| `applied` | 是 | 是否已在本次修改中应用；应用后需要 `clearedBy` 重跑证据 |

`consideredAndRejected`：检查过但判定不成立的疑似问题，写明触发条件和证据，避免下次重复报告。

## 三项计数与结论

- `counts.fail`：`status: fail` 的发现数；`counts.pass`：明确检查且通过的规则数；`counts.unknown`：无法判断的数量。
- `verdict`：`SHIP`、`SHIP WITH FOLLOW-UPS`、`BLOCK`，按 ship-readiness 规则计算。

## 终端/对话中的呈现

```text
UI 评审：/tasks（TasksView.vue）  模式：audit
P1  F-002  design-system:table-selected  表格选中色直接叠加半透明主色，深色下对比不足
    位置：src/views/TasksView.vue:388
    修复：改用 var(--table-row-selected)
P2  F-001  foundations:spacing-ladder  工具栏间距偏离产品约定的 12px
    位置：src/views/TasksView.vue:412
    修复：gap: 12px
计数：fail 2 · pass 14 · unknown 1（axe 未运行：需要登录态）
结论：BLOCK（关键登录态未验证）
```

按级别从高到低排列；每条发现最多三行；`unknown` 项在计数行写明原因。
