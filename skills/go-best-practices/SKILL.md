---
name: go-best-practices
description: "Engineering best practices for Go (1.24-1.27+) projects across Linux, Docker, and macOS Apple Silicon. Covers package architecture, incremental build speed, GOCACHE/GOMODCACHE and multi-worktree disk hygiene, GOTOOLCHAIN convergence, CGO isolation, SQLite migration gotchas, binary stripping vs DAP debugging, modern Go concurrency/error idioms, and tiered test/CI gates. Use when structuring, writing, refactoring, reviewing, building, debugging, testing, or containerizing Go codebases, or when diagnosing slow go build/go test, bloated GOCACHE/System Data, or God packages."
metadata:
  tags:
    - go
    - golang
    - performance
    - architecture
    - build-optimization
    - macos-apple-silicon
  version: "2.1.0"
  go_baseline: "1.24+"
---

# Go Engineering Best Practices

Evidence-driven Go practices (Go 1.24-1.27+) designed for fast incremental compilation, bounded disk footprint across multi-worktree and AI-agent workflows, clean domain boundaries, and production-grade services/daemons on Linux, Docker, and macOS Apple Silicon.

Load companion files on demand:

- Build cache internals, macOS Apple Silicon tuning, DAP debug vs release flags, SQLite matrix, Makefile and Dockerfile templates: `references/build-cache-and-size.md`
- God-package refactoring playbook, modern Go 1.24-1.27+ idioms, `-trimpath`-safe testing, and `.golangci.yml`: `references/architecture-and-testing.md`
- Read-only repository and host cache diagnostic script: `scripts/go-audit.sh [repo-dir] [--skip-cache-du]`
- Dry-run cache, toolchain slice, and Git worktree cleanup planner: `scripts/go-clean-plan.sh [--repo <dir>] [--base <branch>]`

## When to Use

- Designing a new Go service, CLI, daemon, or multi-module repository layout
- Diagnosing slow `go build` / `go test` cycles or multi-gigabyte `GOCACHE` / macOS "System Data" growth
- Refactoring oversized God packages (`internal/service`, `internal/daemon`, `runtime`) without breaking callers
- Standardizing `Makefile`, `Dockerfile`, CI gates, or multi-worktree agent verification workflows
- Auditing CGO boundaries, migrating SQLite drivers, or configuring Delve/DAP debugging alongside `-trimpath`

## 1. Package Architecture & God-Package Decomposition

Go compiles and caches **entire packages as a single `.a` archive**, not individual `.go` files. Package size directly governs incremental rebuild time and `GOCACHE` write amplification.

- **Keep packages bounded**: target **5-30 production files** and **under 10k-15k LOC** per package. Editing one line in a 100k+ LOC package forces full-package recompilation and appends a new 30-300 MiB object to `GOCACHE` on every edit-test cycle.
- **Split by vertical domain, not horizontal layers**: prefer `internal/billing`, `internal/auth`, `internal/scheduler` over catch-all `internal/service`, `internal/models`, or `pkg/utils`.
- **Minimal directory skeleton**:
  - `cmd/<binary>/main.go`: thin composition root (<150 LOC) handling flags/config, dependency wiring, and signal lifecycle only.
  - `internal/<domain>/`: private application packages enforced by the Go compiler.
  - `pkg/`: create only when external modules genuinely import it with stability guarantees.
- **Consumer-owned small interfaces**: define 1-3 method interfaces in the **consuming** package rather than exporting monolithic 30-method `Service` interfaces from providers. This severs transitive compile fan-in and keeps test mocks trivial.
- **Decompose existing God packages incrementally (zero-breakage strangler)**:
  1. Extract zero-dependency leaf types, protocol structs, and sentinel errors into `internal/<domain>/types` first.
  2. Leave temporary type aliases (`type Session = types.Session`) in the original package so hundreds of callers keep compiling unchanged while heavy logic moves out slice by slice.
  3. Never place hand-edited business logic inside codegen directories (`ent/`, protobuf, OpenAPI) so large generated `.a` archives stay permanently hot in `GOCACHE`.

## 2. Build Speed, Toolchain Convergence & Multi-Worktree Cache

Every distinct tuple of `(GoVersion, GOOS, GOARCH, CGO_ENABLED, -trimpath, -race, -tags, -gcflags, -overlay)` creates an isolated cache slice in `GOCACHE`.

- **Converge toolchains without fighting upstream `go.mod`**:
  - `GOTOOLCHAIN=auto` behaves as `local+auto`: whenever the host Go version is **greater than or equal to** a repo's `go.mod` version, Go reuses the host toolchain and downloads nothing.
  - Upgrade the host toolchain (`brew upgrade go` or official release) to match or exceed the highest `go.mod` across your workspace so all repos share one `GOCACHE` version namespace.
  - In repositories you own, declare minor versions (`go 1.26` or `go 1.27`) and omit explicit `toolchain` lines unless reproducing a compiler bug fix. In forked/upstream repos, leave `go.mod` untouched and rely on an upgraded local Go.
- **Enable `-trimpath` across both `build` and `test` for multi-worktree cache reuse**:
  - Without `-trimpath`, absolute directory paths enter compile ActionIDs, causing zero `GOCACHE` sharing across Git worktrees.
  - **Mandatory prerequisite**: never use `runtime.Caller(0)` to locate test fixtures on disk (`-trimpath` rewrites file paths to module-relative strings). Use package-relative `testdata/` (`go test` always sets working directory to the tested package) or `//go:embed`.
- **Default to `CGO_ENABLED=0` and isolate unavoidable CGO**:
  - Confine native bindings (`import "C"`, such as macOS Security/Keychain/AppKit) to tiny leaf packages (`internal/platform/...`) behind `//go:build` constraints with `!cgo` stubs so 95%+ of packages compile and test under pure Go.
  - Avoid stdlib `-overlay` wrappers in everyday edit loops; overlaying low-level packages (`crypto/tls`, `net/http`) invalidates standard cache graphs.
- **Tight edit-loop discipline for humans and AI agents**:
  - Run scoped checks during edits: `go test -trimpath ./internal/<pkg>/...`.
  - Omit `-count=1` on routine runs so Go's test result cache works; use `-count=1` only for non-deterministic or external tests.
  - Reserve `-race` (which forces `CGO_ENABLED=1` and high memory overhead) for concurrency-sensitive packages and pre-merge gates.

## 3. macOS Apple Silicon (`darwin/arm64`) Optimization

- **Bypass `syspolicyd` scan latency on test binaries**: add your terminal, IDE, and local agent runner to **System Settings -> Privacy & Security -> Developer Tools**. Without this, macOS scans every newly linked `.test` binary on first execution.
- **Verify pure `arm64` toolchain**: ensure `uname -m` and `go env GOARCH` both report `arm64`, and check `file "$(command -v golangci-lint)"` so Rosetta 2 `x86_64` binaries do not double lint/build times or split caches.
- **Cap `-race` concurrency to avoid Unified Memory swap**: on 16-32 GiB Apple Silicon Macs, run `CGO_ENABLED=1 go test -p 4 -race ./...` so parallel linkers do not exhaust unified RAM and stall on SSD swap.
- **Exclude caches from Spotlight**: add `~/Library/Caches/go-build` and `~/go/pkg` to **System Settings -> Spotlight -> Search Privacy** to stop `mds_stores` from indexing hundreds of thousands of `.a` objects.
- **Cross-compile CGO to Linux without QEMU**: use `FROM --platform=$BUILDPLATFORM` for pure-Go Docker builds, or `CC="zig cc -target x86_64-linux-musl"` when CGO cross-compilation from macOS is unavoidable.

## 4. Binary Size, Debug Symbols & Disk Hygiene

- **Separate debug/test flags from release stripping**:
  - **Routine build & test**: include `-trimpath`, omit `-ldflags="-s -w"` so Delve (`dlv`) and DAP debuggers retain `__DWARF` symbols (configure DAP `substitutePath` when `-trimpath` is active).
  - **Release binaries** (typically trims 25-35% size while keeping `gopclntab` `file:line` panic stack traces):
    ```bash
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w -X main.version=${VERSION}" -o bin/app ./cmd/app
    ```
  - **Skip UPX** on servers, containers, and signed macOS binaries: it breaks Apple code signing/notarization, prevents shared memory page mapping, and increases cold-start RSS.
- **Keep working trees clean of build artifacts**:
  - Always pass `-o bin/<name>` into a `.gitignore`d directory; never run bare `go build ./cmd/...` in repo root or accumulate `build/release-*` directories.
  - Gate multi-megabyte frontend bundles behind `//go:build embed` with a lightweight `!embed` stub for fast backend iteration.
- **Active cache and worktree governance**:
  - `GOCACHE` has **no size cap** (only a 5-day idle TTL). Run `scripts/go-clean-plan.sh` to audit footprint before cleaning.
  - Reclaim build cache safely anytime via `go clean -cache` and `golangci-lint cache clean`.
  - When auto-downloaded toolchains bloat `GOMODCACHE`, remove only `$(go env GOMODCACHE)/golang.org/toolchain@*` instead of wiping active modules with `go clean -modcache`.
  - Preview `scripts/go-clean-plan.sh --repo <primary> --base <actual-integration-ref> --worktree <exact-secondary-path> --protect <active-path>` first (paths repeatable). A merged HEAD does not prove a workspace is disposable. Check branch policy, agents, open reviews, CI and deployment use outside Git. Only after explicit approval of each path repeat with `--apply-worktrees` from outside those trees. Missing activity information, locks, protected branches, ignored files or changed state block removal. No forced deletion, global prune or cache flags in this step. Requires Python 3.9+ and `lsof` for activity checks.

## 5. Modern Go (1.24-1.27+) Idioms & Verification Ladder

- **Error handling**: wrap once with context at boundaries (`fmt.Errorf("sync node %s: %w", id, err)`), inspect via `errors.Is` / `errors.As`, aggregate cleanup errors via `errors.Join`, and log **or** return (never both at every stack frame).
- **Structured concurrency**: pass `ctx context.Context` as first parameter (never store in structs). Give every goroutine an explicit owner and exit path using `errgroup.WithContext` (with `g.SetLimit(n)`) or `sync.WaitGroup.Go` (Go 1.25+). Listen to `signal.NotifyContext` for graceful shutdown.
- **Modern stdlib first**: prefer `log/slog`, `slices`/`maps`/`cmp`, `net/http.ServeMux` method routing, `os.Root` (Go 1.24+ symlink-safe directory confinement), `t.Context()` and `b.Loop()` (Go 1.24+ testing), and `go get -tool` (`go.mod` tool pinning).
- **Three-tier verification ladder**:
  1. **Fast Gate (edit loop)**: `go test -trimpath ./<touched-pkg>/...`
  2. **Pre-Commit Gate**: `gofmt -l .`, `go vet ./...`, targeted `CGO_ENABLED=1 go test -p 4 -race ./<concurrent-pkg>/...`
  3. **Release / CI Gate**: `golangci-lint run ./...`, `govulncheck ./...`, full `go test -p 4 -race ./...`, and stripped `-trimpath -ldflags="-s -w"` build.

## 6. Gotchas & Common Pitfalls

- **SQLite driver migration (`mattn/go-sqlite3` -> `modernc.org/sqlite`)**: driver name changes from `"sqlite3"` to `"sqlite"`, and DSN query parameters like `_journal_mode=WAL&_busy_timeout=5000` **silently fail** in `modernc.org/sqlite`. Always rewrite DSN pragmas to `_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)` and run concurrent write tests to prevent `SQLITE_BUSY` regressions.
- **Temporary builds**: interrupted builds may leave `$TMPDIR/go-build*` behind. Report candidates only: age and filename alone cannot establish ownership or inactivity.
- **APFS local snapshots hiding freed space**: if `df -h` does not increase after `go clean -cache` on macOS, check Time Machine local snapshots via `tmutil listlocalsnapshots /`.
