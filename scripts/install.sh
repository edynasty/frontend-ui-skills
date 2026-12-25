#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS_SRC="$REPO_DIR/skills"
AGENTS_DIR="$HOME/.agents/skills"
CLAUDE_DIR="$HOME/.claude/skills"
CODEX_DIR="$HOME/.codex/skills"
BIN_DIR="$HOME/.local/bin"

DRY_RUN=0
REPLACE=0
UNINSTALL=0
NO_BIN=0

usage() {
  cat <<'EOF'
Usage: ./scripts/install.sh [options]

Symlink the skills from this repository into:
  ~/.agents/skills/<name>      -> <repo>/skills/<name>
  ~/.claude/skills/<name>      -> ../../.agents/skills/<name>
  ~/.codex/skills/<name>       -> ../../.agents/skills/<name>
  ~/.local/bin/skills-doctor   -> ../../.agents/skills/skills-doctor/scripts/doctor.py

Options:
  --dry-run    Preview actions without changing the filesystem
  --replace    Back up conflicting files/dirs and replace stale symlinks
  --uninstall  Remove only symlinks pointing into this repository's skills/
  --no-bin     Skip linking ~/.local/bin/skills-doctor
  -h, --help   Show this help message
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --replace) REPLACE=1 ;;
    --uninstall) UNINSTALL=1 ;;
    --no-bin) NO_BIN=1 ;;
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

if [ "$UNINSTALL" -eq 1 ]; then
  removed=0
  skipped=0
  remove_if_owned() {
    local dst="$1"
    if [ ! -L "$dst" ]; then
      return 0
    fi
    local resolved
    resolved="$(resolve_path "$dst")"
    case "$resolved" in
      "$SKILLS_SRC_REAL"/*)
        if [ "$DRY_RUN" -eq 1 ]; then
          echo "WOULD REMOVE: $dst -> $(readlink "$dst")"
        else
          rm -f "$dst"
          echo "REMOVED: $dst"
        fi
        removed=$((removed + 1))
        ;;
      *)
        echo "SKIP (not owned): $dst -> $(readlink "$dst")"
        skipped=$((skipped + 1))
        ;;
    esac
  }

  # Remove downstream links first so they still resolve through ~/.agents/skills.
  if [ "$NO_BIN" -eq 0 ]; then
    remove_if_owned "$BIN_DIR/skills-doctor"
  fi
  for name in "${SKILLS[@]}"; do
    remove_if_owned "$CLAUDE_DIR/$name"
    remove_if_owned "$CODEX_DIR/$name"
  done
  for name in "${SKILLS[@]}"; do
    remove_if_owned "$AGENTS_DIR/$name"
  done
  echo "Summary: removed=$removed skipped=$skipped dry_run=$DRY_RUN"
  exit 0
fi

# Preflight all targets before mutating anything.
conflicts=()
declare_targets() {
  local name
  for name in "${SKILLS[@]}"; do
    printf '%s\t%s\t%s\t%s\n' ".agents" "$AGENTS_DIR/$name" "$SKILLS_SRC/$name" "$SKILLS_SRC_REAL/$name"
    printf '%s\t%s\t%s\t%s\n' ".claude" "$CLAUDE_DIR/$name" "../../.agents/skills/$name" "$SKILLS_SRC_REAL/$name"
    printf '%s\t%s\t%s\t%s\n' ".codex" "$CODEX_DIR/$name" "../../.agents/skills/$name" "$SKILLS_SRC_REAL/$name"
  done
  if [ "$NO_BIN" -eq 0 ] && [ -f "$SKILLS_SRC/skills-doctor/scripts/doctor.py" ]; then
    printf '%s\t%s\t%s\t%s\n' ".local-bin" "$BIN_DIR/skills-doctor" "../../.agents/skills/skills-doctor/scripts/doctor.py" "$SKILLS_SRC_REAL/skills-doctor/scripts/doctor.py"
  fi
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
if [ "$NO_BIN" -eq 0 ]; then
  ensure_dir "$BIN_DIR"
fi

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

echo "Summary: skills=${#SKILLS[@]} linked=$linked up_to_date=$uptodate backed_up=$backed_up replaced_links=$replaced_links dry_run=$DRY_RUN"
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

if [ "$NO_BIN" -eq 0 ]; then
  case ":$PATH:" in
    *":$BIN_DIR:"*) echo "OK: $BIN_DIR is on PATH" ;;
    *) echo "TIP: Add $BIN_DIR to PATH to run skills-doctor directly" ;;
  esac
fi
