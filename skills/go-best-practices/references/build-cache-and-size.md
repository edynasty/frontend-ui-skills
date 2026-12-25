# Go Build Speed, Cache Mechanics, macOS Apple Silicon & Packaging Reference

## 1. How `GOCACHE` and `GOTOOLCHAIN` Interact (Why Disk Explodes to 40+ GiB)

- **Content-addressed & append-only**: every compiled package produces an action entry (`*-a`) and archive (`*-d` containing `__.PKGDEF` and `_go_.o`).
- **No capacity cap**: Go's built-in trimmer (`trim.txt`) runs at most once per 24h and only evicts entries untouched for **5 days**. There is no `GOCACHE_MAX_SIZE` setting in standard `cmd/go` (use Go 1.24+ `GOCACHEPROG` only when custom remote/bounded caching is required).
- **The 4-factor multiplication trap**:
  1. **God packages**: a 90k-680k LOC package compiles into a 30-325 MiB `_go_.o`. Editing 1 line across 100 agent test iterations writes 3-30 GiB of superseded archives inside the 5-day window.
  2. **Multi-worktree without `-trimpath`**: without `-trimpath`, absolute directory paths enter compile ActionIDs. Identical source across 50+ Git worktrees gets zero `GOCACHE` hits.
  3. **Toolchain version fragmentation**: `GOTOOLCHAIN=auto` acts as `local+auto`. If host Go is `1.26.5` while repos declare `1.26.9` and `1.27.5`, Go downloads full ~244 MiB toolchains into `GOMODCACHE/golang.org/toolchain@*` and creates separate `GOCACHE` slices per toolchain version. Upgrading host Go to `>= 1.27.5` converges every repo onto the single host toolchain without editing upstream `go.mod` files.
  4. **Flag drift across targets**: running `build` with `(CGO_ENABLED=0, -trimpath)` and `test` with `(CGO_ENABLED=1, no -trimpath)` forces separate cache graphs for the same source tree.

### Diagnostic Commands

```bash
# 1. Inspect cache and toolchain sizes in parallel
du -sh "$(go env GOCACHE)" "$(go env GOMODCACHE)"
du -sh "$(go env GOMODCACHE)/golang.org/toolchain@"* 2>/dev/null

# 2. Count packages that would recompile right now (dry-run, zero writes)
go build -trimpath -n ./cmd/app 2>&1 | grep -c '/compile '

# 3. Debug why a package missed GOCACHE (scope to one small package)
GODEBUG=gocachehash=1 go build -trimpath ./internal/smallpkg 2>&1 | head -n 60

# 4. Debug why go test re-ran instead of returning (cached)
GODEBUG=gocachetest=1 go test -trimpath ./internal/smallpkg
```

---

## 2. macOS Apple Silicon (`darwin/arm64`) Tuning Checklist

1. **Developer Tools allowlist (`syspolicyd` bypass)**:
   - macOS evaluates code signatures and notarization policies via `syspolicyd` / `trustd` whenever a newly linked binary executes. `go test ./...` links and spawns dozens of unique `.test` executables.
   - Open **System Settings -> Privacy & Security -> Developer Tools** and enable your terminal app, IDE, and local agent daemon.
2. **Eliminate Rosetta 2 (`x86_64`) contamination**:
   ```bash
   uname -m                                    # must be arm64
   go env GOARCH                               # must be arm64
   file "$(command -v go)"                     # Mach-O 64-bit executable arm64
   file "$(command -v golangci-lint)"          # ensure linter is also native arm64
   ```
3. **Prevent Unified Memory swap stalls on `-race`**:
   - `-race` requires `CGO_ENABLED=1`, instruments memory accesses, and spikes compile/link RAM. On 16-32 GiB Macs running IDEs/containers, cap package concurrency: `CGO_ENABLED=1 go test -p 4 -race ./...`.
4. **Reclaim hidden macOS "System Data"**:
   - `~/Library/Caches/go-build` (`GOCACHE`) -> `go clean -cache`
   - `~/Library/Caches/golangci-lint` -> `golangci-lint cache clean`
   - `${TMPDIR}go-build*` can include active jobs. Inventory only: `find "${TMPDIR:-/tmp}" -maxdepth 1 -type d -name 'go-build[0-9]*' -mtime +1 -print`. Never infer safe deletion from age alone.
   - Targeted toolchain cleanup (preserves downloaded third-party modules):
     ```bash
     chmod -R u+w "$(go env GOMODCACHE)/golang.org/toolchain@"* 2>/dev/null || true
     rm -rf "$(go env GOMODCACHE)/golang.org/toolchain@"*
     ```
   - Exclude `~/Library/Caches/go-build` and `~/go/pkg` from **Spotlight Search Privacy**.
   - If `df -h` free space does not rise after large deletions, inspect APFS local snapshots: `tmutil listlocalsnapshots /` and thin if needed (`tmutil thinlocalsnapshots / 20000000000 4`).

---

## 3. Binary Size, `-trimpath`, and Delve / DAP Debugging

### Go Executable Sections

| Section | Typical Share | Purpose | Strip in Release? |
| :--- | :--- | :--- | :--- |
| `__TEXT / __text` | 30-50% | Compiled machine instructions | Reduce via dependency & codegen hygiene |
| `__TEXT / __gopclntab` | 15-25% | Runtime `file:line` stack traces & GC metadata | **No** (preserved even with `-s -w`) |
| `__DWARF` (`__zdebug_*`) | 20-30% | Source-level debugging symbols for `dlv` / DAP | **Yes** via `-ldflags="-w"` (keep in dev/debug!) |
| `__LINKEDIT` / `.symtab` | 5-10% | Standard symbol table | **Yes** via `-ldflags="-s"` |
| `__DATA_CONST / __rodata` | 5-40% | Constants and `//go:embed` payloads | Gate large UI assets behind `//go:build embed` |

### Flag Discipline Across Modes

- **Test & Dev (`go test -trimpath`)**: shares compile cache across Git worktrees while retaining DWARF symbols.
- **Interactive Delve / DAP Debug (`build-debug`)**: keep DWARF (never pass `-s -w`) and disable inlining (`-gcflags="all=-N -l"`). If debugging a `-trimpath` binary in DAP/VS Code, configure `substitutePath` from module path to workspace root.
- **Release (`build`)**: pass `-trimpath -ldflags="-s -w -X ..."`. Do not apply `upx` to servers, containers, or signed macOS apps.

```bash
# Inspect embedded build flags/deps and top 30 largest symbols
go version -m ./bin/app
go tool nm -size ./bin/app | sort -rnk2 | head -n 30
```

---

## 4. CGO Isolation, Cross-Compilation & SQLite Migration

### Isolating Platform CGO

1. Place `import "C"` calls (Keychain, AppKit, IOKit) in small leaf packages (`internal/platform/keychain`) with `*_darwin.go` build tags.
2. Provide `//go:build !cgo` stub implementations returning a clean `ErrUnavailable` so core packages compile and test under `CGO_ENABLED=0`.
3. When cross-compiling a CGO binary from macOS M1 to Linux `amd64`, use `zig cc` instead of a Linux VM:
   ```bash
   CGO_ENABLED=1 GOOS=linux GOARCH=amd64 \
     CC="zig cc -target x86_64-linux-musl" \
     go build -trimpath -ldflags="-s -w -extldflags '-static'" -o bin/app-linux-amd64 ./cmd/app
   ```

### SQLite Driver Matrix & Migration Trap

| Driver | CGO | Cold Compile | Cross-Compile | Critical Notes |
| :--- | :---: | :--- | :--- | :--- |
| `modernc.org/sqlite` | No | ~7-8s | Native `GOOS/GOARCH` | Driver name `"sqlite"`; use `_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)`. Pin one version across repos. |
| `ncruces/go-sqlite3` | No | Fast (WASM) | Native `GOOS/GOARCH` | Pure Go via `wazero`; clean modern API; slight WASM boundary cost on micro-queries. |
| `github.com/mattn/go-sqlite3` | Yes | ~15-20s (`clang`) | Needs C cross-CC | Driver name `"sqlite3"`; uses `_journal_mode=WAL&_busy_timeout=5000`. |

- **Migration warning**: replacing `mattn/go-sqlite3` with `modernc.org/sqlite` without rewriting `_journal_mode=WAL` to `_pragma=journal_mode(WAL)` silently leaves SQLite in rollback-journal mode, causing `SQLITE_BUSY` under concurrent writes. Verify at startup with `PRAGMA journal_mode;` asserting `"wal"`.

---

## 5. Production `Makefile` Template (Cache-Aligned & Apple Silicon Ready)

```makefile
BINARY    ?= app
PKG       ?= ./cmd/$(BINARY)
CGO_BUILD ?= 0
RACE_P    ?= 4
VERSION   ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
COMMIT    ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo unknown)
LDFLAGS   := -s -w -X main.version=$(VERSION) -X main.commit=$(COMMIT)

.PHONY: build build-debug test test-pkg test-race vet lint vuln clean

# Release binary: stripped, trimpath, gitignored bin/ output
build:
	@mkdir -p bin
	CGO_ENABLED=$(CGO_BUILD) go build -trimpath -ldflags="$(LDFLAGS)" -o bin/$(BINARY) $(PKG)

# DAP / Delve debug binary: preserves DWARF symbols and disables optimizations
build-debug:
	@mkdir -p bin
	CGO_ENABLED=$(CGO_BUILD) go build -gcflags="all=-N -l" -o bin/$(BINARY)-debug $(PKG)

# Fast cached tests: aligned CGO_ENABLED + -trimpath shares cache across worktrees
test:
	CGO_ENABLED=$(CGO_BUILD) go test -trimpath ./...

# Targeted edit-loop test: make test-pkg TARGET=./internal/foo/...
test-pkg:
	CGO_ENABLED=$(CGO_BUILD) go test -trimpath $(TARGET)

# Bounded-concurrency race gate (prevents unified-memory swap stalls on Apple Silicon)
test-race:
	CGO_ENABLED=1 go test -p $(RACE_P) -trimpath -race ./...

vet:
	CGO_ENABLED=$(CGO_BUILD) go vet ./...

lint:
	golangci-lint run ./...

vuln:
	go run golang.org/x/vuln/cmd/govulncheck@latest ./...

clean:
	rm -rf bin dist
```

---

## 6. Multi-Stage `Dockerfile` (Native `$BUILDPLATFORM` Cross-Compile)

```dockerfile
# syntax=docker/dockerfile:1.7

ARG GO_VERSION=1.27

# Always run Go compiler natively on host arch (arm64 on M1) - zero QEMU emulation
FROM --platform=$BUILDPLATFORM golang:${GO_VERSION}-alpine AS builder

ARG TARGETOS=linux
ARG TARGETARCH
ARG VERSION=dev
ARG COMMIT=unknown

WORKDIR /src

COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download

COPY . .
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=${TARGETOS} GOARCH=${TARGETARCH} \
    go build -trimpath \
      -ldflags="-s -w -X main.version=${VERSION} -X main.commit=${COMMIT}" \
      -o /out/app ./cmd/app

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/app /app
USER nonroot:nonroot
ENTRYPOINT ["/app"]
```
