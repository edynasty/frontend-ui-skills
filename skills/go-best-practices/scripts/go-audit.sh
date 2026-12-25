#!/usr/bin/env bash
set -euo pipefail

TARGET="."
SKIP_CACHE_DU=0

for arg in "$@"; do
  case "$arg" in
    --skip-cache-du) SKIP_CACHE_DU=1 ;;
    -h|--help)
      echo "Usage: $(basename "$0") [repo-dir] [--skip-cache-du]"
      exit 0
      ;;
    *) TARGET="$arg" ;;
  esac
done

if [ ! -d "$TARGET" ]; then
  echo "error: directory not found: $TARGET" >&2
  exit 1
fi
TARGET="$(cd "$TARGET" && pwd)"

echo "=== Go Engineering Audit (v2.0): $TARGET ==="

# 1. Toolchain, Architecture & Parallel Cache Footprint
echo ""
echo "[1] Toolchain, Host Architecture & Cache Footprint"
LOCAL_GO="$(go version 2>/dev/null || echo 'go not found')"
HOST_OS="$(uname -s)"
HOST_ARCH="$(uname -m)"
GO_ARCH="$(go env GOARCH 2>/dev/null || echo 'unknown')"
GOCACHE_DIR="$(go env GOCACHE 2>/dev/null || true)"
GOMODCACHE_DIR="$(go env GOMODCACHE 2>/dev/null || true)"
GOTOOLCHAIN_VAL="$(go env GOTOOLCHAIN 2>/dev/null || true)"
CGO_VAL="$(go env CGO_ENABLED 2>/dev/null || true)"

echo "  local go       : $LOCAL_GO"
echo "  host / GOARCH  : $HOST_OS/$HOST_ARCH | GOARCH=$GO_ARCH"
if [ "$HOST_OS" = "Darwin" ] && [ "$HOST_ARCH" = "x86_64" ]; then
  SYSCTL_ARM="$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)"
  if [ "$SYSCTL_ARM" = "1" ]; then
    echo "  WARN           : shell is running under Rosetta 2 (x86_64 on Apple Silicon)!"
  fi
fi
if command -v golangci-lint >/dev/null 2>&1; then
  LINT_BIN="$(command -v golangci-lint)"
  LINT_FILE="$(file "$LINT_BIN" 2>/dev/null || true)"
  if [ "$HOST_OS" = "Darwin" ] && [ "$GO_ARCH" = "arm64" ] && echo "$LINT_FILE" | grep -q "x86_64" && ! echo "$LINT_FILE" | grep -q "arm64"; then
    echo "  WARN           : golangci-lint ($LINT_BIN) is x86_64-only (Rosetta overhead)"
  fi
fi
echo "  CGO_ENABLED    : $CGO_VAL | GOTOOLCHAIN: $GOTOOLCHAIN_VAL"

if [ "$SKIP_CACHE_DU" -eq 0 ]; then
  TMP_AUDIT="$(mktemp -d "${TMPDIR:-/tmp}/go-audit.XXXXXX")"
  trap 'rm -rf "$TMP_AUDIT"' EXIT

  if [ -n "$GOCACHE_DIR" ] && [ -d "$GOCACHE_DIR" ]; then
    (du -sh "$GOCACHE_DIR" 2>/dev/null | awk '{print $1}' > "$TMP_AUDIT/gocache") &
  fi
  if [ -n "$GOMODCACHE_DIR" ] && [ -d "$GOMODCACHE_DIR" ]; then
    (du -sh "$GOMODCACHE_DIR" 2>/dev/null | awk '{print $1}' > "$TMP_AUDIT/gomod") &
  fi
  LINT_CACHE=""
  if [ -d "$HOME/Library/Caches/golangci-lint" ]; then
    LINT_CACHE="$HOME/Library/Caches/golangci-lint"
  elif [ -d "$HOME/.cache/golangci-lint" ]; then
    LINT_CACHE="$HOME/.cache/golangci-lint"
  fi
  if [ -n "$LINT_CACHE" ]; then
    (du -sh "$LINT_CACHE" 2>/dev/null | awk '{print $1}' > "$TMP_AUDIT/lint") &
  fi
  wait

  if [ -f "$TMP_AUDIT/gocache" ]; then
    echo "  GOCACHE        : $(cat "$TMP_AUDIT/gocache") ($GOCACHE_DIR)"
  fi
  if [ -f "$TMP_AUDIT/gomod" ]; then
    TC_COUNT="$(find "$GOMODCACHE_DIR/golang.org" -maxdepth 1 -type d -name 'toolchain@*' 2>/dev/null | wc -l | tr -d ' ')"
    echo "  GOMODCACHE     : $(cat "$TMP_AUDIT/gomod") (auto-downloaded toolchains: $TC_COUNT)"
  fi
  if [ -f "$TMP_AUDIT/lint" ]; then
    echo "  golangci-cache : $(cat "$TMP_AUDIT/lint") ($LINT_CACHE)"
  fi
  TMP_GO_BUILDS="$(find "${TMPDIR:-/tmp}" -maxdepth 1 -name 'go-build*' 2>/dev/null | wc -l | tr -d ' ')"
  if [ "${TMP_GO_BUILDS:-0}" -gt 0 ]; then
    echo "  TMPDIR orphans : $TMP_GO_BUILDS go-build* dir(s) in ${TMPDIR:-/tmp}"
  fi
else
  echo "  cache du       : skipped (--skip-cache-du)"
fi

if [ -f "$TARGET/go.mod" ]; then
  MOD_GO="$(awk '/^go[[:space:]]+/ {print $2; exit}' "$TARGET/go.mod")"
  MOD_TC="$(awk '/^toolchain[[:space:]]+/ {print $2; exit}' "$TARGET/go.mod")"
  echo "  go.mod         : go $MOD_GO${MOD_TC:+ (toolchain $MOD_TC)}"
fi

# 2. Python-assisted read-only repository static analysis
python3 - "$TARGET" <<'PY'
import os, re, sys, subprocess

root = sys.argv[1]
SKIP_SRC_DIRS = {".git", "node_modules", "vendor", ".worktrees", "wt", "dist", "build", "archives", "bench"}
MACHO_ELF = {b"\xcf\xfa\xed\xfe", b"\xce\xfa\xed\xfe", b"\xca\xfe\xba\xbe", b"\x7fELF"}

pkgs = {}
cgo_files = []
ungated_embeds = []
gated_embeds = []
caller_tests = []
sqlite_legacy_dsn = []
large_bins = []

for dp, dns, fns in os.walk(root):
    rel_dir = os.path.relpath(dp, root)
    rel_parts = set(rel_dir.split(os.sep))
    in_skip_src = bool(rel_parts & SKIP_SRC_DIRS)
    dns[:] = [d for d in dns if d not in (".git", "node_modules", "vendor", ".worktrees", "wt", "bench", "archives")]

    go_files = []
    for fn in fns:
        fp = os.path.join(dp, fn)
        try:
            st = os.lstat(fp)
        except OSError:
            continue
        if not os.path.isfile(fp) or os.path.islink(fp):
            continue
        if st.st_size >= 5 * 1024 * 1024:
            try:
                with open(fp, "rb") as f:
                    if f.read(4) in MACHO_ELF:
                        large_bins.append((st.st_size, os.path.relpath(fp, root)))
            except OSError:
                pass
        if not in_skip_src and fn.endswith(".go"):
            go_files.append(fn)

    if not go_files:
        continue

    pf = tf = loc = 0
    for fn in go_files:
        fp = os.path.join(dp, fn)
        try:
            with open(fp, errors="ignore") as fh:
                txt = fh.read()
        except OSError:
            continue
        loc += txt.count("\n")
        rel_f = os.path.relpath(fp, root)
        if fn.endswith("_test.go"):
            tf += 1
            if "runtime.Caller(" in txt:
                caller_tests.append(rel_f)
        else:
            pf += 1
        if re.search(r'(?m)^\s*(?:import\s+)?"C"\s*$', txt):
            cgo_files.append(rel_f)
        if "//go:embed" in txt:
            head_lines = "\n".join(txt.splitlines()[:15])
            if "//go:build" in head_lines:
                gated_embeds.append(rel_f)
            else:
                ungated_embeds.append(rel_f)
        if "_journal_mode=" in txt and "_pragma=" not in txt:
            sqlite_legacy_dsn.append(rel_f)
    pkgs[rel_dir] = (pf, tf, loc)

print("\n[2] Package Cohesion (Top 10 by LOC)")
total_loc = sum(v[2] for v in pkgs.values())
print(f"  packages: {len(pkgs)}, total LOC: {total_loc}")
hotspots = 0
for rel, (pf, tf, loc) in sorted(pkgs.items(), key=lambda x: -x[1][2])[:10]:
    flag = "  <-- GOD PKG" if (pf > 30 or loc > 15000) else ""
    if flag:
        hotspots += 1
    print(f"  {rel:45s} {pf:3d} prod / {tf:3d} test  {loc:7d} LOC{flag}")
if hotspots:
    print(f"  WARN: {hotspots} package(s) exceed 30 prod files or 15k LOC (slow incremental rebuilds & GOCACHE growth)")

print("\n[3] CGO, Embed, SQLite DSN & -trimpath Compatibility")
print(f"  import \"C\" files      : {len(cgo_files)}" + (f" ({', '.join(cgo_files[:5])})" if cgo_files else ""))
print(f"  //go:embed (ungated)  : {len(ungated_embeds)} (build-tag gated: {len(gated_embeds)})")
print(f"  runtime.Caller tests  : {len(caller_tests)}" + (f"  <-- check before enabling -trimpath ({', '.join(caller_tests[:4])})" if caller_tests else " (safe for -trimpath)"))

gomod = os.path.join(root, "go.mod")
has_modernc = False
if os.path.exists(gomod):
    gm = open(gomod, errors="ignore").read()
    has_modernc = "modernc.org/sqlite" in gm
    cgo_deps = [d for d in ("github.com/mattn/go-sqlite3", "github.com/marcboeker/go-duckdb", "github.com/smacker/go-tree-sitter") if d in gm]
    heavy_deps = [d for d in ("entgo.io/ent", "github.com/aws/aws-sdk-go-v2", "k8s.io/", "google.golang.org/api", "modernc.org/sqlite") if d in gm]
    if cgo_deps:
        print(f"  CGO module deps       : {', '.join(cgo_deps)}")
    if heavy_deps:
        print(f"  notable heavy deps    : {', '.join(heavy_deps)}")

if has_modernc and sqlite_legacy_dsn:
    print(f"  WARN SQLite DSN       : modernc.org/sqlite present with _journal_mode= in {', '.join(sqlite_legacy_dsn[:4])} (use _pragma=journal_mode(WAL)!)")

print("\n[4] Leftover Large Binaries (>=5 MiB) & Git Worktrees")
large_bins.sort(reverse=True)
if large_bins:
    tot = sum(s for s, _ in large_bins)
    print(f"  found {len(large_bins)} binary file(s), total {tot/1024/1024:.1f} MiB:")
    for sz, rp in large_bins[:10]:
        print(f"    {sz/1024/1024:6.1f} MiB  {rp}")
else:
    print("  none")

wt = subprocess.run(["git", "-C", root, "worktree", "list"], capture_output=True, text=True)
if wt.returncode == 0:
    wt_cnt = len([l for l in wt.stdout.splitlines() if l.strip()])
    warn = "  <-- run go-clean-plan.sh --repo to audit stale worktrees" if wt_cnt > 5 else ""
    print(f"  git worktrees         : {wt_cnt}{warn}")

print("\n[5] Build & Test Config Alignment")
mf = os.path.join(root, "Makefile")
if os.path.exists(mf):
    mtxt = open(mf, errors="ignore").read()
    has_trim = "-trimpath" in mtxt
    has_sw = "-s -w" in mtxt or ("-s" in mtxt and "-w" in mtxt)
    has_cgo0 = "CGO_ENABLED=0" in mtxt
    test_has_trim = bool(re.search(r'go\s+test[^\n]*-trimpath', mtxt))
    print(f"  Makefile build        : -trimpath={has_trim}  -s -w={has_sw}  CGO_ENABLED=0={has_cgo0}")
    print(f"  Makefile go test      : -trimpath={test_has_trim}" + ("  <-- align test with -trimpath for cross-worktree cache reuse" if has_trim and not test_has_trim else ""))
else:
    print("  Makefile              : absent")

df = os.path.join(root, "Dockerfile")
if os.path.exists(df):
    dtxt = open(df, errors="ignore").read()
    has_bp = "BUILDPLATFORM" in dtxt
    has_cm = "type=cache" in dtxt
    print(f"  Dockerfile            : --platform=$BUILDPLATFORM={has_bp}  BuildKit cache mount={has_cm}")
PY
