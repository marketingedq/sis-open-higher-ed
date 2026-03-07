#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./common.sh
source "$SCRIPT_DIR/common.sh"

usage() {
  cat <<'EOF'
Usage:
  swarm-status.sh [--session NAME]

Options:
  --session NAME   tmux session name (default: sis)
  -h, --help       Show this help text
EOF
}

SESSION_NAME="sis"

while [ $# -gt 0 ]; do
  case "$1" in
    --session)
      SESSION_NAME="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

ROOT="$(codex_repo_root_or_die)"
RUNS_DIR="$ROOT/.codex/runs"

printf 'Repository: %s\n' "$ROOT"
printf 'HEAD: %s\n' "$(git -C "$ROOT" rev-parse --short HEAD)"

if git -C "$ROOT" remote get-url origin >/dev/null 2>&1; then
  printf 'Origin: %s\n' "$(git -C "$ROOT" remote get-url origin)"
else
  printf 'Origin: <not configured>\n'
fi

printf '\nWorktrees:\n'
git -C "$ROOT" worktree list

printf '\nLatest run artifacts:\n'
if find "$RUNS_DIR" -mindepth 1 -maxdepth 1 -type l -name 'latest-*' -print -quit >/dev/null 2>&1; then
  find "$RUNS_DIR" -mindepth 1 -maxdepth 1 -type l -name 'latest-*' | sort | while read -r link; do
    printf '%s -> %s\n' "$(basename "$link")" "$(readlink "$link")"
  done
else
  printf 'No latest-* run symlinks found.\n'
fi

printf '\nTmux session:\n'
if tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
  tmux list-windows -t "$SESSION_NAME"
else
  printf 'tmux session "%s" is not running.\n' "$SESSION_NAME"
fi
