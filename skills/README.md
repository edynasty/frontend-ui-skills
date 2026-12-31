# Frontend UI & Desktop Design Skills Index

This directory contains the 14 cross-project, framework-neutral frontend UI and desktop design Agent Skills in `frontend-ui-skills`. Compatible with macOS and Linux (ARM64 / x86_64).

## Entry & Core Disciplines (5)

| Skill | Origin | Summary |
|---|---|---|
| [`ui-design`](ui-design/SKILL.md) | Authored · 6.2 | Preserve, polish, redesign, create, explore, and audit. Derive [direction from content and references](ui-design/references/direction.md) and route by renderer. Standalone web prototypes offer 5 starters, 12 looks, 40 visual specimens, offline fonts and screenshot audits. |
| [`interaction-design`](interaction-design/SKILL.md) | Authored | Complex forms, async races, live-polling IME safety, mutation error preservation, double-submit guards, batch operations, and focus management. |
| [`design-system`](design-system/SKILL.md) | Authored | Extract semantic tokens, theme mappings, and component variants from existing products and migrate consumers safely. |
| [`data-visualization`](data-visualization/SKILL.md) | Authored | Chart selection, metric definitions, valid comparisons, and accessible fallbacks. |
| [`frontend-performance`](frontend-performance/SKILL.md) | Authored | Diagnose initial load, interaction lag, and frame drops; verify improvements with controlled measurements. |

## Foundations & Platform Conventions (4)

| Skill | Origin | Summary |
|---|---|---|
| [`design-foundations`](design-foundations/SKILL.md) | Authored | Numeric crosswalk across Apple HIG, Material 3, Fluent 2, Carbon, Atlassian, and Ant Design (spacing ladder, breakpoints, hit targets, control density, typography, and radii). Reference only — does not dictate brand style. |
| [`desktop-principles`](desktop-principles/SKILL.md) | Open source · `AThevon/genjutsu` | Desktop UX principles (hover states, pointer precision, keyboard shortcuts, context menus, focus management, and multi-window workflows). |
| [`macos-design-guidelines`](macos-design-guidelines/SKILL.md) | Open source · `ehmo/platform-design-skills` | SwiftUI/AppKit menus (incl. accessory `Edit`), unified toolbar scroll-edge/zoom/SDK linkage, localized split-pane layout, stable hover actions, scroll stability, and macOS 26+ Liquid Glass. |
| [`native-feel-cross-platform-desktop`](native-feel-cross-platform-desktop/SKILL.md) | Open source · `yetone/native-feel-skill` | Cross-platform desktop architecture and pitfalls for native-grade launch speed, windowing, input handling, and materials. |

## Direction, Reference Catalog & Motion (4)

| Skill | Origin | Summary |
|---|---|---|
| [`impeccable`](impeccable/SKILL.md) | Open source · `pbakaus/impeccable` (`v4.13.20`) | On-demand design review workflows (`critique`, `audit`, `polish`, and `detect`). Start new builds and redesigns with `ui-design`. |
| [`frontend-design`](frontend-design/SKILL.md) | Open source · `anthropics/skills` | Short visual-direction guidance for standalone showcase surfaces when explicitly requested. |
| [`ui-ux-pro-max`](ui-ux-pro-max/SKILL.md) | Open source · `nextlevelbuilder/ui-ux-pro-max-skill` | Offline searchable UI/UX lookup catalog for targeted queries (chart types, font pairings, stack guidelines) rather than whole-page design overrides. |
| [`ui-animation`](ui-animation/SKILL.md) | Open source · `mblode/agent-skills` | Live gestures, stable counters, springs, transitions, sparse UI sound, recorded curve fitting and [seekable product demos](ui-animation/examples/rail.html). |

## Browser and Native macOS Verification (1)

| Skill | Origin | Summary |
|---|---|---|
| [`ui-verification`](ui-verification/SKILL.md) | Open source · `mblode/agent-skills` | Browser probes for accessibility, focus, layout, [motion replay](ui-verification/probes/motion-replay.md), themes, failure injection and exploratory testing; [native Mac probe](ui-verification/probes/macos-layout.md) for window geometry, hover and material review. |

## Maintenance & Precedence

- **Provenance & versioning**: Local versions and customizations live in [`ui-skills-provenance.json`](../ui-skills-provenance.json); CLI-managed upstream entries live in [`.skill-lock.json`](../.skill-lock.json). Compare base/local/upstream with `python3 scripts/doctor.py --compare ...` before upgrading customized skills.
- **Symlink sharing**: Run `./scripts/install.sh` from the repository root to link each skill into `~/.agents/skills/<name>` and create relative symlinks `../../.agents/skills/<name>` in `~/.claude/skills/` and `~/.codex/skills/`. This `README.md` is intentionally not symlinked into `~/.agents/skills/` so coexisting user skills are unaffected.
- **Project precedence**: When a repository defines its own `.agents/skills/<name>`, the project-level edition takes precedence over the global one.
