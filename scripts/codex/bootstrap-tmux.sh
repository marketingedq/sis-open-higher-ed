#!/usr/bin/env bash

set -euo pipefail

SESSION_NAME="${1:-sis}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if ! command -v tmux >/dev/null 2>&1; then
  echo "tmux is required but was not found in PATH." >&2
  exit 1
fi

if tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
  printf 'tmux session "%s" already exists.\n' "$SESSION_NAME"
  printf 'Attach with: tmux attach -t %s\n' "$SESSION_NAME"
  exit 0
fi

tmux new-session -d -s "$SESSION_NAME" -n control -c "$ROOT"
tmux new-window -t "$SESSION_NAME" -n ui -c "$ROOT"
tmux new-window -t "$SESSION_NAME" -n platform -c "$ROOT"
tmux new-window -t "$SESSION_NAME" -n domain -c "$ROOT"
tmux new-window -t "$SESSION_NAME" -n review -c "$ROOT"
tmux send-keys -t "$SESSION_NAME:control" "$ROOT/scripts/codex/start-orchestrator.sh" C-m
tmux select-window -t "$SESSION_NAME:control"

printf 'Created tmux session "%s"\n' "$SESSION_NAME"
printf 'Windows: control, ui, platform, domain, review\n'
printf 'Attach with: tmux attach -t %s\n' "$SESSION_NAME"
