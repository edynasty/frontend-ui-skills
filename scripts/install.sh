#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS_SRC="$REPO_DIR/skills"
AGENTS_DIR="$HOME/.agents/skills"
CLAUDE_DIR="$HOME/.claude/skills"
CODEX_DIR="$HOME/.codex/skills"

DRY_RUN=0
REPLACE=0
UNINSTALL=0

usage() {
  cat <<'EOF'
Usage: ./scripts/install.sh [options]

Symlink the skills from this repository into:
  ~/.agents/skills/<name>      -> <repo>/skills/<name>
  ~/.claude/skills/<name>      -> ../../.agents/skills/<name>
  ~/.codex/skills/<name>       -> ../../.agents/skills/<name>

Options:
  --dry-run    Preview actions without changing the filesystem
  --replace    Back up conflicting files/dirs and replace stale symlinks
  --uninstall  Remove only symlinks pointing into this repository's skills/
  -h, --help   Show this help message
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --replace) REPLACE=1 ;;
    --uninstall) UNINSTALL=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
  shift
done

if [ ! -d "$SKILLS_SRC" ]; then
  echo "ERROR: skills directory not found: $SKILLS_SRC" >&2
  exit 2
fi

resolve_path() {
  local target="$1"
  if command -v python3 >/dev/null 2>&1; then
    python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$target"
  elif command -v realpath >/dev/null 2>&1; then
    realpath -m "$target" 2>/dev/null || realpath "$target" 2>/dev/null || printf '%s\n' "$target"
  else
    printf '%s\n' "$target"
  fi
}

SKILLS_SRC_REAL="$(resolve_path "$SKILLS_SRC")"

SKILLS=()
for entry in "$SKILLS_SRC"/*/; do
  [ -d "$entry" ] || continue
  [ -f "${entry}SKILL.md" ] || continue
  SKILLS+=("$(basename "$entry")")
done

if [ "${#SKILLS[@]}" -eq 0 ]; then
  echo "ERROR: no skills with SKILL.md found in $SKILLS_SRC" >&2
  exit 2
fi

is_repo_owned_link() {
  local dst="$1"
  [ -L "$dst" ] || return 1
  local raw resolved
  raw="$(readlink "$dst")"
  resolved="$(resolve_path "$dst")"
  case "$resolved" in
    "$SKILLS_SRC_REAL"/*) return 0 ;;
  esac
  case "$raw" in
    "$SKILLS_SRC"/*|"$SKILLS_SRC_REAL"/*) return 0 ;;
  esac
  return 1
}

if [ "$UNINSTALL" -eq 1 ]; then
  removed=0
  skipped=0

  uninstall_dir() {
    local dir="$1"
    [ -d "$dir" ] || return 0
    local dst name
    for dst in "$dir"/* "$dir"/.[!.]* "$dir"/..?*; do
      [ -L "$dst" ] || continue
      name="$(basename "$dst")"
      if is_repo_owned_link "$dst"; then
        if [ "$DRY_RUN" -eq 1 ]; then
          echo "WOULD REMOVE: $dst -> $(readlink "$dst")"
        else
          rm -f "$dst"
          echo "REMOVED: $dst"
        fi
        removed=$((removed + 1))
      elif [ -f "$SKILLS_SRC/$name/SKILL.md" ]; then
        echo "SKIP (not owned): $dst -> $(readlink "$dst")"
        skipped=$((skipped + 1))
      fi
    done
  }

  # Remove downstream links first so they still resolve through ~/.agents/skills.
  uninstall_dir "$CLAUDE_DIR"
  uninstall_dir "$CODEX_DIR"
  uninstall_dir "$AGENTS_DIR"
  echo "Summary: removed=$removed skipped=$skipped dry_run=$DRY_RUN"
  exit 0
fi

# Collect orphaned symlinks pointing into this repo for skills no longer in skills/.
pruned=0
collect_orphans() {
  local dir="$1"
  [ -d "$dir" ] || return 0
  local dst name raw
  for dst in "$dir"/*; do
    [ -L "$dst" ] || continue
    name="$(basename "$dst")"
    [ -f "$SKILLS_SRC/$name/SKILL.md" ] && continue
    raw="$(readlink "$dst")"
    if is_repo_owned_link "$dst"; then
      printf '%s\n' "$dst"
    elif [ "$raw" = "../../.agents/skills/$name" ] && is_repo_owned_link "$AGENTS_DIR/$name"; then
      printf '%s\n' "$dst"
    fi
  done
}

# Preflight all targets before mutating anything.
conflicts=()
declare_targets() {
  local name
  for name in "${SKILLS[@]}"; do
    printf '%s\t%s\t%s\t%s\n' ".agents" "$AGENTS_DIR/$name" "$SKILLS_SRC/$name" "$SKILLS_SRC_REAL/$name"
    printf '%s\t%s\t%s\t%s\n' ".claude" "$CLAUDE_DIR/$name" "../../.agents/skills/$name" "$SKILLS_SRC_REAL/$name"
    printf '%s\t%s\t%s\t%s\n' ".codex" "$CODEX_DIR/$name" "../../.agents/skills/$name" "$SKILLS_SRC_REAL/$name"
  done
}

is_up_to_date() {
  local dst="$1" desired="$2" expected_real="$3"
  [ -L "$dst" ] || return 1
  local cur_link cur_real
  cur_link="$(readlink "$dst")"
  cur_real="$(resolve_path "$dst")"
  [ "$cur_link" = "$desired" ] && [ "$cur_real" = "$expected_real" ]
}

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$HOME/.agents/.backup-frontend-ui-skills-$STAMP"

while IFS=$'\t' read -r host dst desired expected_real; do
  if is_up_to_date "$dst" "$desired" "$expected_real"; then
    continue
  fi
  if [ -e "$dst" ] || [ -L "$dst" ]; then
    if [ "$REPLACE" -eq 0 ]; then
      conflicts+=("$dst")
    fi
  fi
done < <(declare_targets)

if [ "${#conflicts[@]}" -gt 0 ]; then
  echo "ERROR: found ${#conflicts[@]} conflicting path(s). Re-run with --replace to back up and replace:" >&2
  for c in "${conflicts[@]}"; do
    echo "  - $c" >&2
  done
  exit 1
fi

# Prune orphaned links for removed skills (downstream before .agents).
for d in "$CLAUDE_DIR" "$CODEX_DIR" "$AGENTS_DIR"; do
  while IFS= read -r orphan; do
    [ -n "$orphan" ] || continue
    if [ "$DRY_RUN" -eq 1 ]; then
      echo "WOULD PRUNE: $orphan -> $(readlink "$orphan")"
    else
      rm -f "$orphan"
      echo "PRUNED: $orphan"
    fi
    pruned=$((pruned + 1))
  done < <(collect_orphans "$d")
done

linked=0
uptodate=0
backed_up=0
replaced_links=0

ensure_dir() {
  local d="$1"
  if [ "$DRY_RUN" -eq 1 ]; then
    [ -d "$d" ] || echo "WOULD MKDIR: $d"
  else
    mkdir -p "$d"
  fi
}

ensure_dir "$AGENTS_DIR"
ensure_dir "$CLAUDE_DIR"
ensure_dir "$CODEX_DIR"

while IFS=$'\t' read -r host dst desired expected_real; do
  if is_up_to_date "$dst" "$desired" "$expected_real"; then
    uptodate=$((uptodate + 1))
    continue
  fi
  if [ -L "$dst" ]; then
    if [ "$DRY_RUN" -eq 1 ]; then
      echo "WOULD REPLACE LINK: $dst ($(readlink "$dst")) -> $desired"
    else
      rm -f "$dst"
      ln -s "$desired" "$dst"
      echo "LINKED (replaced symlink): $dst -> $desired"
    fi
    replaced_links=$((replaced_links + 1))
    linked=$((linked + 1))
  elif [ -e "$dst" ]; then
    local_name="$(basename "$dst")"
    backup_path="$BACKUP_DIR/$host/$local_name"
    if [ "$DRY_RUN" -eq 1 ]; then
      echo "WOULD BACKUP: $dst -> $backup_path"
      echo "WOULD LINK:   $dst -> $desired"
    else
      mkdir -p "$BACKUP_DIR/$host"
      mv "$dst" "$backup_path"
      ln -s "$desired" "$dst"
      echo "BACKED UP: $dst -> $backup_path"
      echo "LINKED:    $dst -> $desired"
    fi
    backed_up=$((backed_up + 1))
    linked=$((linked + 1))
  else
    if [ "$DRY_RUN" -eq 1 ]; then
      echo "WOULD LINK: $dst -> $desired"
    else
      ln -s "$desired" "$dst"
      echo "LINKED: $dst -> $desired"
    fi
    linked=$((linked + 1))
  fi
done < <(declare_targets)

echo "Summary: skills=${#SKILLS[@]} linked=$linked up_to_date=$uptodate backed_up=$backed_up replaced_links=$replaced_links pruned=$pruned dry_run=$DRY_RUN"
if [ "$backed_up" -gt 0 ] && [ "$DRY_RUN" -eq 0 ]; then
  echo "Backup directory: $BACKUP_DIR"
fi

if [ -f "$HOME/.gemini/config/skills.json" ]; then
  if grep -q '\.agents/skills' "$HOME/.gemini/config/skills.json"; then
    echo "OK: ~/.gemini/config/skills.json already references .agents/skills"
  else
    echo "TIP: Add $AGENTS_DIR to ~/.gemini/config/skills.json for Antigravity discovery"
  fi
else
  echo "TIP: ~/.gemini/config/skills.json not found; Antigravity users can register $AGENTS_DIR there"
fi
