#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  bootstrap-tmux.sh [--session NAME]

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

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if ! command -v tmux >/dev/null 2>&1; then
  echo "tmux is required but was not found in PATH." >&2
  exit 1
fi

window_exists() {
  local name="$1"

  tmux list-windows -t "$SESSION_NAME" -F '#W' | grep -Fxq "$name"
}

ensure_window() {
  local name="$1"

  if window_exists "$name"; then
    return 0
  fi

  tmux new-window -t "$SESSION_NAME" -n "$name" -c "$ROOT" >/dev/null
}

session_created=0

if ! tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
  tmux new-session -d -s "$SESSION_NAME" -n control -c "$ROOT"
  session_created=1
fi

ensure_window "control"
ensure_window "ui"
ensure_window "platform"
ensure_window "domain"
ensure_window "review"

if [ "$session_created" -eq 1 ]; then
  tmux send-keys -t "$SESSION_NAME:control" "$ROOT/scripts/codex/start-orchestrator.sh" C-m
fi

tmux select-window -t "$SESSION_NAME:control"

if [ "$session_created" -eq 1 ]; then
  printf 'Created tmux session "%s"\n' "$SESSION_NAME"
else
  printf 'tmux session "%s" already existed; ensured required windows.\n' "$SESSION_NAME"
fi

printf 'Windows: control, ui, platform, domain, review\n'
printf 'Attach with: tmux attach -t %s\n' "$SESSION_NAME"
