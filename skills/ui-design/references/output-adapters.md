# Output Adapters (Audit Format)

This file is the single source of truth for audit findings, the three-state counts, and the ship verdict. `ui-verification/references/evidence-output.md` only appends `session`, `verification`, `clearedBy`, and related fields—it does not redefine the fields here.

## Document Shape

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

## Finding

```json
{
  "id": "F-001",
  "rule": "foundations:spacing-ladder",
  "tier": "P2",
  "status": "fail",
  "title": "Toolbar button gap deviates from the agreed 12px",
  "where": [
    { "file": "src/views/TasksView.vue", "line": 412 },
    { "route": "/tasks", "selector": ".toolbar" }
  ],
  "observed": "gap: 10px",
  "expected": "gap: 8px or 12px (component-level spacing)",
  "fix": "Use the toolbar's existing spacing token to match the adjacent filter bar",
  "applied": false
}
```

| Field | Required | Description |
|---|---|---|
| `id` | Yes | Unique within the audit, incrementing from `F-001` |
| `rule` | Yes | Rule ID. Prefer IDs from `ui-verification/references/rule-coverage.md`; otherwise use a source prefix: `foundations:`, `design-system:`, `impeccable:`, `axe:`, `runtime:`, `explore:` |
| `tier` | When `status` is `fail` | `P0`–`P3`; see [ship-readiness.md](ship-readiness.md) |
| `status` | Yes | `fail`, `pass`, or `unknown` (cannot verify; must state why, never treat as pass) |
| `title` | Yes | One-sentence problem statement |
| `where` | Yes | Source location (file + line) and/or runtime location (route + selector) |
| `observed` | When `status` is `fail` | Actual value; replace static inference with measurements from the target renderer when available |
| `expected` | When threshold exists | Rule requirement |
| `fix` | When `status` is `fail` | Concrete change recommendation |
| `applied` | Yes | Whether applied during this edit; applied fixes require `clearedBy` rerun evidence |

`consideredAndRejected`: suspected issues checked and rejected, recording the trigger condition and evidence so they are not re-reported next time.

## Counts and Verdict

- `counts.fail`: number of `status: fail` findings; `counts.pass`: number of explicitly verified passing rules; `counts.unknown`: number of rules that could not be determined.
- `verdict`: `SHIP`, `SHIP WITH FOLLOW-UPS`, or `BLOCK`, calculated per ship-readiness rules.

## Terminal / Chat Presentation

```text
UI Audit: /tasks (TasksView.vue)  mode: audit
P1  F-002  design-system:table-selected  Selected row overlays translucent primary color; contrast fails in dark mode
    Where: src/views/TasksView.vue:388
    Fix: Use var(--table-row-selected)
P2  F-001  foundations:spacing-ladder  Toolbar gap deviates from the product's agreed 12px
    Where: src/views/TasksView.vue:412
    Fix: gap: 12px
Counts: fail 2 · pass 14 · unknown 1 (axe skipped: active session required)
Verdict: BLOCK (critical authenticated flow unverified)
```

Sort from highest tier down; keep each finding to at most three lines; state the reason for every `unknown` item on the counts line.
