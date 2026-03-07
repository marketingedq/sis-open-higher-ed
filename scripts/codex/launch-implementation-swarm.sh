#!/usr/bin/env bash

set -euo pipefail

SESSION_NAME="${1:-sis}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

require_clean_repo() {
  if ! git -C "$ROOT" diff --quiet || ! git -C "$ROOT" diff --cached --quiet; then
    echo "Commit or stash current changes before launching the implementation swarm." >&2
    exit 1
  fi
}

ensure_session() {
  "$ROOT/scripts/codex/bootstrap-tmux.sh" "$SESSION_NAME" >/dev/null
}

ensure_worktree() {
  local branch="$1"
  local path="$2"

  if [ -d "$path/.git" ] || git -C "$ROOT" worktree list --porcelain | grep -Fq "worktree $path"; then
    return 0
  fi

  "$ROOT/scripts/codex/prepare-worktree.sh" --branch "$branch" --path "$path" >/dev/null
}

send_worker() {
  local window="$1"
  local task="$2"
  local worktree="$3"
  local brief="$4"

  tmux send-keys -t "$SESSION_NAME:$window" C-c
  tmux send-keys -t "$SESSION_NAME:$window" "cd \"$ROOT\"" C-m
  tmux send-keys -t "$SESSION_NAME:$window" \
    "\"$ROOT/scripts/codex/run-worker.sh\" --task \"$task\" --worktree \"$worktree\" --brief \"$brief\"" C-m
}

require_clean_repo
ensure_session

UI_WORKTREE="$(dirname "$ROOT")/$(basename "$ROOT")-wt-ui-shell"
DOMAIN_WORKTREE="$(dirname "$ROOT")/$(basename "$ROOT")-wt-domain-models"
PLATFORM_WORKTREE="$(dirname "$ROOT")/$(basename "$ROOT")-wt-platform-foundation"

ensure_worktree "worker/ui-app-shell" "$UI_WORKTREE"
ensure_worktree "worker/domain-models" "$DOMAIN_WORKTREE"
ensure_worktree "worker/platform-foundation" "$PLATFORM_WORKTREE"

send_worker "ui" "ui-app-shell" "$UI_WORKTREE" "$ROOT/.codex/briefs/001-ui-app-shell.md"
send_worker "domain" "domain-models" "$DOMAIN_WORKTREE" "$ROOT/.codex/briefs/002-domain-models.md"
send_worker "platform" "platform-foundation" "$PLATFORM_WORKTREE" "$ROOT/.codex/briefs/003-platform-foundation.md"

cat <<EOF
Implementation swarm launched in tmux session "$SESSION_NAME".

Windows:
- control: attended orchestrator
- ui: ui-app-shell worker
- domain: domain-models worker
- platform: platform-foundation worker
- review: manual review and promotion

Attach with:
tmux attach -t $SESSION_NAME
EOF
