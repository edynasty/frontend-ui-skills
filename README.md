# frontend-ui-skills

A focused, framework-neutral collection of **14 frontend UI & desktop design Agent Skills** covering UI design, interaction, design systems, data visualization, frontend performance, motion, platform guidelines, and verification in browsers and native Mac windows. Compatible with macOS and Linux (ARM64 / x86_64).

See [skills/README.md](skills/README.md) for the full skill catalog.

## Included Skills (14)

- **Entry & core disciplines (5)**: `ui-design` (6.2), `interaction-design`, `design-system`, `data-visualization`, `frontend-performance`
- **Foundations & platform conventions (4)**: `design-foundations`, `desktop-principles`, `macos-design-guidelines`, `native-feel-cross-platform-desktop`
- **Direction, reference catalog & motion (4)**: `impeccable`, `frontend-design`, `ui-ux-pro-max`, `ui-animation`
- **Browser and native macOS verification (1)**: `ui-verification`

## Working from references

- **“Make this feel less generic.”** Start with `ui-design`’s [direction guide](skills/ui-design/references/direction.md). Identify what a person needs to see first, which relationship to borrow from each reference, and what to remove without losing function.
- **“Give this control weight without lag.”** Use `ui-animation` for direct input and release. For scripted product demos, open the [offline rail example](skills/ui-animation/examples/rail.html) in a browser to play, scrub or seek a specific frame.
- **“Does it still jump between screenshots?”** Use `ui-verification`’s [motion replay probe](skills/ui-verification/probes/motion-replay.md) to measure stationary elements during input or compare repeated demo frames out of order.

## Quick Install

### Option 1: `npx` (npm package, recommended standalone)

```bash
# List bundled skills
npx frontend-ui-skills --list

# Preview copies, symlinks, pruning, and conflicts (no changes made)
npx frontend-ui-skills --dry-run

# Install all 14 skills (fails safely without deleting anything if conflicts exist)
npx frontend-ui-skills

# Install only selected skills (repeatable or comma-separated)
npx frontend-ui-skills --skill ui-design,ui-verification

# Back up conflicting files/dirs to ~/.agents/.backup-frontend-ui-skills-<timestamp>/ and replace
npx frontend-ui-skills --replace

# Remove only skills managed by this CLI (leaves unrelated skills intact)
npx frontend-ui-skills --uninstall
```

`npx frontend-ui-skills` copies each skill into `~/.agents/skills/<name>` (never symlinking into the ephemeral `npx` cache) and tracks ownership in `~/.agents/.frontend-ui-skills-manifest.json`. Subsequent upgrades update unmodified managed copies automatically; locally edited skills are protected unless `--replace` is passed.

### Option 2: `npx skills` (skills.sh)

```bash
# List discoverable skills
npx skills add edynasty/frontend-ui-skills --list

# Install from GitHub
npx skills add edynasty/frontend-ui-skills
```

### Option 3: Git clone + symlink installer

```bash
git clone https://github.com/edynasty/frontend-ui-skills.git
cd frontend-ui-skills

# Preview symlinks, pruning, and conflicts (no changes made)
./scripts/install.sh --dry-run

# Install (fails safely without deleting anything if conflicts exist)
./scripts/install.sh

# Back up conflicting directories to ~/.agents/.backup-frontend-ui-skills-<timestamp>/ and replace
./scripts/install.sh --replace
```

Other flags:

- `--uninstall`: remove only symlinks pointing into this repository's `skills/` directory; leaves all other skills intact.

Both installers manage only the 14 skills in this repository (and automatically prune orphaned managed entries when skills are removed during a full install). They never modify unrelated skills in `~/.agents/skills`, `~/.claude/skills`, or `~/.codex/skills`, and never install `skills/README.md` into `~/.agents/skills`.

## Multi-Agent Discovery

| Path | Consumer | Install target |
|---|---|---|
| `~/.agents/skills/<name>` | Antigravity, `omp`, general agents | Copied directory (`npx frontend-ui-skills`) or symlink to `<repo>/skills/<name>` (`./scripts/install.sh`) |
| `~/.claude/skills/<name>` | Claude Code | Relative symlink `../../.agents/skills/<name>` |
| `~/.codex/skills/<name>` | Codex | Relative symlink `../../.agents/skills/<name>` |

## Verification & Regression Scripts

Repository maintenance scripts live under `scripts/` (not installed as a skill):

Requirements: Python 3.9+ with PyYAML (`scripts/doctor.py`), Node.js 22+ (`ui-design` scripts).

```bash
# Validate repository skills and host symlinks
python3 scripts/doctor.py

# Validate repository skills standalone (no host symlink checks)
python3 scripts/doctor.py --root skills

# Validate all skills installed under ~/.agents/skills
python3 scripts/doctor.py --root ~/.agents/skills

# Run automated protection and browser regressions
PYTHONDONTWRITEBYTECODE=1 python3 scripts/regression.py
```

### Native macOS verification

For SwiftUI/AppKit, use `macos-design-guidelines` with the [native layout probe](skills/ui-verification/probes/macos-layout.md). Its optional XCTest helper requires a Mac with Xcode 26+ and a test target. Compare real pane widths and localized text, measure hover movement, and inspect the composited window for Liquid Glass. Browser checks cover web content, not native controls.

### Headless Linux Notes (ARM64 / x86_64)

- A `ui-design: Chrome/CHROME_PATH not found` warning from `scripts/doctor.py` is expected when Chrome/Chromium is not installed; exit code remains `0`.
- `scripts/regression.py` automatically skips browser tests when Python Playwright or Chrome/Chromium is missing while still running all local protection checks.
- To enable `skills/ui-design/scripts/look.mjs` and browser regressions on headless Linux, install Chromium/Chrome and Python Playwright and set `CHROME_PATH` if needed.

## Scope Notes

- Visual specimen files under `skills/ui-design/specimens/` (paired 1:1 with pre-rendered screenshots) and upstream Python search/locale test suites under `skills/ui-ux-pro-max/` are kept intact verbatim from their sources.

## License & Attribution

- Locally authored skills, docs, and scripts are licensed under the [MIT License](LICENSE).
- Bundled third-party skills and `ui-design` vendor assets retain their original upstream licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [skills/ui-design/references/sources.md](skills/ui-design/references/sources.md).
