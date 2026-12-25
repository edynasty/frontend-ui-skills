#!/usr/bin/env bash
set -euo pipefail

# Safe dry-run Go cache, toolchain slice, and Git worktree cleanup planner.
# Mutates NOTHING unless explicit --apply-* flags are provided.

REPO=""
BASE_REF=""
APPLY_CACHE=0
APPLY_TOOLCHAINS=0
APPLY_WORKTREES=0
WORKTREES=()

while [ $# -gt 0 ]; do
  case "$1" in
    --repo)
      REPO="${2:-}"
      shift 2
      ;;
    --base)
      BASE_REF="${2:-}"
      shift 2
      ;;
    --apply-cache)
      APPLY_CACHE=1
      shift
      ;;
    --apply-toolchains)
      APPLY_TOOLCHAINS=1
      shift
      ;;
    --worktree|--protect)
      if [ -z "${2:-}" ]; then echo "error: $1 requires a path" >&2; exit 2; fi
      WORKTREES+=("$1" "$2")
      shift 2
      ;;
    --apply-worktrees)
      APPLY_WORKTREES=1
      shift
      ;;
    -h|--help)
      cat <<EOF
Usage: $(basename "$0") [options]

Default mode is DRY-RUN (read-only). Pass explicit --apply-* flags to execute cleanup.

Options:
  --repo <dir>          Audit Git worktrees under <dir> for safe cleanup candidates
  --base <ref>          Integration ref (preview: main/master/primary HEAD; required for worktree removal)
  --worktree <path>     Exact secondary worktree to consider for removal (repeatable; no globs)
  --protect <path>      Never remove this path or a worktree containing it (repeatable)
  --apply-cache         Execute 'go clean -cache' and 'golangci-lint cache clean'; temporary files are report-only
  --apply-toolchains    Remove auto-downloaded GOMODCACHE/golang.org/toolchain@* slices (keeps module deps)
  --apply-worktrees     Requires --repo, --base and --worktree. Only clean, merged, inactive targets; never prunes.
EOF
      exit 0
      ;;
    *)
      echo "error: unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [ "$APPLY_WORKTREES" -eq 1 ] && { [ -z "$REPO" ] || [ -z "$BASE_REF" ] || [ ${#WORKTREES[@]} -eq 0 ]; }; then
  echo 'error: --apply-worktrees needs --repo, --base and an explicit --worktree path' >&2
  exit 2
fi
if [ ${#WORKTREES[@]} -gt 0 ] && [ -z "$REPO" ]; then echo 'error: specify --repo' >&2; exit 2; fi
if [ "$APPLY_WORKTREES" -eq 1 ] && [ $((APPLY_CACHE + APPLY_TOOLCHAINS)) -ne 0 ]; then
  echo 'error: do not mix worktree removal with cache operations' >&2; exit 2
fi

MODE_LABEL="DRY-RUN (no files will be deleted)"
if [ "$APPLY_CACHE" -eq 1 ] || [ "$APPLY_TOOLCHAINS" -eq 1 ] || [ "$APPLY_WORKTREES" -eq 1 ]; then
  MODE_LABEL="APPLY MODE (cache=$APPLY_CACHE, toolchains=$APPLY_TOOLCHAINS, worktrees=$APPLY_WORKTREES)"
fi

echo "=== Go Disk & Worktree Hygiene Plan ==="
echo "Mode: $MODE_LABEL"

GOCACHE_DIR="$(go env GOCACHE 2>/dev/null || true)"
GOMODCACHE_DIR="$(go env GOMODCACHE 2>/dev/null || true)"

echo ""
echo "[1] Build & Linter Caches"
if [ -n "$GOCACHE_DIR" ] && [ -d "$GOCACHE_DIR" ]; then
  SZ="$(du -sh "$GOCACHE_DIR" 2>/dev/null | awk '{print $1}')"
  echo "  GOCACHE              : $SZ ($GOCACHE_DIR)"
  if [ "$APPLY_CACHE" -eq 1 ]; then
    go clean -cache
    echo "    -> cleaned GOCACHE via 'go clean -cache'"
  fi
fi

for lc in "$HOME/Library/Caches/golangci-lint" "$HOME/.cache/golangci-lint"; do
  if [ -d "$lc" ]; then
    LSZ="$(du -sh "$lc" 2>/dev/null | awk '{print $1}')"
    echo "  golangci-lint cache  : $LSZ ($lc)"
    if [ "$APPLY_CACHE" -eq 1 ] && command -v golangci-lint >/dev/null 2>&1; then
      golangci-lint cache clean
      echo "    -> cleaned golangci-lint cache"
    fi
  fi
done

STALE_TMP="$(find "${TMPDIR:-/tmp}" -maxdepth 1 -type d -name 'go-build[0-9]*' -mtime +1 2>/dev/null | wc -l | tr -d ' ')"
echo "  TMPDIR old candidates: $STALE_TMP dir(s), report only; age does not prove inactivity"

echo ""
echo "[2] Auto-Downloaded Go Toolchain Slices (Preserving Module Cache)"
if [ -n "$GOMODCACHE_DIR" ] && [ -d "$GOMODCACHE_DIR/golang.org" ]; then
  FOUND_TC=0
  while IFS= read -r tc_dir; do
    [ -z "$tc_dir" ] && continue
    FOUND_TC=$((FOUND_TC + 1))
    TSZ="$(du -sh "$tc_dir" 2>/dev/null | awk '{print $1}')"
    echo "  toolchain slice      : $TSZ  $(basename "$tc_dir")"
    if [ "$APPLY_TOOLCHAINS" -eq 1 ]; then
      chmod -R u+w "$tc_dir" 2>/dev/null || true
      rm -rf "$tc_dir"
      echo "    -> removed $(basename "$tc_dir")"
    fi
  done < <(find "$GOMODCACHE_DIR/golang.org" -maxdepth 1 -type d -name 'toolchain@*' 2>/dev/null | sort)
  if [ "$FOUND_TC" -eq 0 ]; then
    echo "  none found"
  fi
else
  echo "  none found"
fi

if [ -n "$REPO" ]; then
  if [ ! -d "$REPO" ]; then
    echo "error: --repo directory not found: $REPO" >&2
    exit 1
  fi
  echo ""
  echo "[3] Git Worktree Safety Audit ($REPO)"
  python3 - "$REPO" "$BASE_REF" "$APPLY_WORKTREES" ${WORKTREES[@]+"${WORKTREES[@]}"} <<'PY'
from pathlib import Path
import os, re, shutil, subprocess, sys

repo, base, apply = sys.argv[1:4]
repo = Path(repo).resolve(strict=True)
selected, protected = set(), {repo, Path.cwd().resolve()}
for option, arg in zip(sys.argv[4::2], sys.argv[5::2]):
    path = Path(arg).resolve()
    (selected if option == '--worktree' else protected).add(path)
if apply == '1' and not selected:
    sys.exit('error: specify at least one --worktree')

def git(at, *args):
    return subprocess.run(['git', '--no-optional-locks', '-C', at, *args], capture_output=True)

def entries():
    result = git(repo, 'worktree', 'list', '--porcelain', '-z')
    result.check_returncode()
    worktrees = {}
    for block in result.stdout.split(b'\0\0'):
        if not block: continue
        record = {}
        for field in block.split(b'\0'):
            key, _, value = os.fsdecode(field).partition(' ')
            record[key] = value
        worktrees[Path(record['worktree']).resolve()] = record
    return worktrees

all_wt = entries()
main = next(iter(all_wt))
if selected - (set(all_wt) - {main}):
    sys.exit('error: requested path is not an exact secondary worktree')

def resolve(ref):
    r = git(repo, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}')
    return r.stdout.decode().strip() if not r.returncode else None

base = base or next((r for r in ('main', 'master') if resolve(r)), all_wt[main].get('HEAD', 'HEAD'))
base_sha = resolve(base)
if not base_sha: sys.exit('error: cannot resolve integration ref')
print(f'  integration: {base} ({base_sha[:12]})')
lsof = shutil.which('lsof')
UNRELATED_MOUNT_WARN = re.compile(r"^lsof: WARNING: can't stat\(\) \S+ file system (/.+)$")

def has_unexpected_lsof_stderr(raw_stderr, target_path):
    lines = raw_stderr.decode('utf-8', 'replace').splitlines()
    i = 0
    while i < len(lines):
        m = UNRELATED_MOUNT_WARN.match(lines[i])
        if m:
            mnt = Path(m.group(1).strip())
            if mnt != target_path and mnt not in target_path.parents and target_path not in mnt.parents:
                i += 1
                if i < len(lines) and lines[i].strip() == 'Output information may be incomplete.':
                    i += 1
                continue
        return True
    return False

def reason(path, wt):
    if not path.is_dir() or {'prunable','bare','locked','detached'} & wt.keys(): return 'missing, locked, bare or detached'
    branch = wt.get('branch', '').removeprefix('refs/heads/')
    if not branch or branch in {'main','master','dev','develop','test','staging','prod',base} or branch.startswith(('release/','hotfix/')):
        return 'protected branch'
    if any(path == p or path in p.parents for p in protected): return 'protected path or current workspace'
    if any(path in p.parents for p in all_wt): return 'contains another worktree'
    if git(repo, 'merge-base', '--is-ancestor', wt['HEAD'], base_sha).returncode: return 'unmerged or ancestry unknown'
    st = git(path, 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--ignore-submodules=none')
    if st.returncode or st.stdout: return 'modified, untracked, ignored or unreadable files'
    if not lsof: return 'cannot determine activity: lsof unavailable'
    try:
        usage = subprocess.run([lsof, '-nP', '-F', 'p', '+D', path], capture_output=True, timeout=8)
    except (OSError, subprocess.TimeoutExpired):
        return 'cannot determine activity'
    if usage.stdout or usage.returncode != 1 or has_unexpected_lsof_stderr(usage.stderr, path): return 'in use or activity unknown'

plans = []
for path, wt in all_wt.items():
    if path == main or (selected and path not in selected): continue
    skip = reason(path, wt)
    print(f'  {path}: {skip or "candidate (check external use before approving)"}')
    if not skip: plans.append((path, wt))
if apply == '1':
    if len(plans) != len(selected): sys.exit('refused: one or more requested worktrees are protected')
    for path, wt in plans:
        if resolve(base) != base_sha or entries() != all_wt or reason(path, wt):
            sys.exit(f'refused: changed state or activity at {path}')
        subprocess.run(['git', '-C', repo, 'worktree', 'remove', '--', path], check=True)
        del all_wt[path]
        print(f'  removed: {path}')
PY
fi
