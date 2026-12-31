---
name: interaction-design
description: Design or fix state transitions, concurrency, error recovery, and accessible interaction for complex flows such as multi-step forms, batch actions, async search, and save conflicts. Do not use for visual polish alone, isolated motion tuning, pure backend concurrency, or browser-only verification.
metadata:
  version: "1.2.0"
---

# Complex Interaction Design

`ui-design` coordinates overall UI work; this skill covers behavior only and does not re-route entry points. Start by reusing the project's existing interaction conventions, controls, and data-fetching patterns. Express only the decisions needed in the plan or code — do not create extra spec documents or force a state-machine library.

## Define What "Done" Means First

Walk through the real task end to end: which record and version are being modified? Who is allowed to act? Which actions update only a local draft, and which step actually commits? Treat server confirmation or the project's persistence contract as truth — never treat pressing a button as success.

For branching flows, clarify: **current state + event and guard -> next state, available actions, preserved input, feedback, and focus**. Keep draft state, confirmed data, and in-flight requests separate instead of mixing booleans that can represent success and failure at the same time.

- Offer retry on initial load failure; when refreshing the same scope fails, you may keep stale results while clearly marking them as outdated. Distinguish no data yet, empty filter results, and no permission; never keep showing restricted content after access expires.
- Clarify what is discarded on leave, back, or cancel. Confirm before navigation only when real unsaved work would be lost. Scope recoverable drafts by user and record, and never silently persist sensitive inputs.

## Reads and Writes Do Not Share One Retry Policy

| Scenario | Decision |
|---|---|
| Search A, then search B; A returns last | Identify the active request by query and request sequence ID. Stale responses must never overwrite B's results, errors, or loading state. Cancel old requests when possible; debouncing is not a substitute for staleness checks. |
| Rapid double-click, or Enter and click firing together | Share one submission guard across all triggers and lock only conflicting actions. If the endpoint supports idempotency, reuse the same key for retries of the same intent and mint a new key when content changes. |
| Write times out or user closes the dialog | Stopping the wait does not cancel server execution. Check status by operation ID or refresh before retrying. When outcome is unknown, show "Outcome unconfirmed" with a verification path — do not auto-resubmit or claim rollback. |
| User edits again while autosave is in flight | Serialize saves per record or use conditional writes with version checks. An older receipt confirms only its matching version and must not clear newer edits. On version conflict, preserve local input, show remote differences, and let the user decide. |
| Batch action partially succeeds | Clarify up front whether the action targets the current page or all matching records. Report succeeded, definitively failed, and unknown items separately per record. Retry only retryable failures; verify unknown items first. |
| Background polling or live stream ticks while the user types or composes IME text | Separate composer/draft state from polled list state, diff silent poll payloads before mutating observable state (zero redraws when unchanged), and never overwrite, re-bind, or remount an active text input during IME composition (`NSTextInputClient.hasMarkedText()` on macOS; `event.isComposing` / `compositionstart`–`compositionend` on Web). Defer non-urgent list mutations or keep the native editor view intact until composition commits, and suppress loading spinners on silent polls. |
| Action fails, then an immediate or periodic refresh runs | Store mutation errors independently from read-refresh state (or guard refresh with `preserveActionError`). A follow-up refresh—even in `defer`/`finally`—must never clear an unread mutation error; clear it only on retry, explicit dismissal, or scope change, and surface specific domain refusal reasons rather than silent no-ops. |
| Streaming AI response or live tool log appends while the user reads or approves an action | Auto-scroll only when the user is already pinned near the bottom edge; disengage immediately on upward scroll and show a non-intrusive jump-to-latest control without stealing composer focus. Keep human-in-the-loop approval gates keyed to the exact tool call ID and parameters so a timeout, cancellation, or retry never approves a mutated action silently. |

Apply optimistic UI updates only for low-risk, reversible edits; on failure, roll back only that change without overwriting later actions. Undo must actually restore the underlying data. Before irreversible actions, state the target object, count, and consequence (for example, "Permanently delete 3 contracts").

## Make It Completable and Recoverable

Use native platform semantics and visible focus indicators. Provide keyboard and touch alternatives (such as "Move up / Move down") for drag-and-drop. When a modal opens, move focus inside and trap it; on close, return focus to the trigger (or to a neighboring row / list heading if the original row was deleted). Closing a dialog must never imply cancelling an already submitted job.

Preserve user input on validation failure, associate errors directly with fields, and move focus to the first invalid field or a navigable error summary on submit. Announce async outcomes through an accessible status region without stealing focus, relying only on color, or flashing transient tips (for example, "Saved 8 items, 2 failed — View failures").

Verify by event sequence, not static screenshots: pick the path most likely to lose data, reverse response order, trigger duplicates, or navigate back mid-flight, then recover using the keyboard alone. State the expected data, available actions, and focus target; never report untested paths as passing.
