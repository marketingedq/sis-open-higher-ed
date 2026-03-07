#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./common.sh
source "$SCRIPT_DIR/common.sh"

usage() {
  cat <<'EOF'
Usage:
  launch-implementation-swarm.sh [options]

Options:
  --session NAME         tmux session name (default: sis)
  --base-ref REF         Base ref used to seed worker worktrees (default: main or HEAD)
  --refresh              Refresh worker worktrees from the latest base ref (default)
  --no-refresh           Reuse existing worker worktrees without resetting them
  --force-refresh        Refresh worker worktrees and discard local worker changes
  --search               Enable web search for all worker runs
  --no-search            Disable web search for all worker runs
  --execution-mode MODE  `bypass` or `sandbox` (default: bypass)
  --sandbox MODE         Worker sandbox mode (default: danger-full-access)
  --approval POLICY      Worker approval policy (default: never)
  --bypass-sandbox       Alias for --execution-mode bypass
  --push-remote NAME     Push main and active worker branches to this remote after refresh
  --ui-brief FILE        Override the UI worker brief path
  --domain-brief FILE    Override the domain worker brief path
  --platform-brief FILE  Override the platform worker brief path
  -h, --help             Show this help text

Environment:
  CODEX_WORKER_EXECUTION_MODE
  CODEX_WORKER_SANDBOX_MODE
  CODEX_WORKER_APPROVAL_POLICY
  CODEX_WORKER_SEARCH
EOF
}

SESSION_NAME="sis"
BASE_REF=""
REFRESH=1
FORCE_REFRESH=0
WORKER_SEARCH="${CODEX_WORKER_SEARCH:-0}"
WORKER_EXECUTION_MODE="${CODEX_WORKER_EXECUTION_MODE:-bypass}"
WORKER_SANDBOX_MODE="${CODEX_WORKER_SANDBOX_MODE:-danger-full-access}"
WORKER_APPROVAL_POLICY="${CODEX_WORKER_APPROVAL_POLICY:-never}"
UI_BRIEF=""
DOMAIN_BRIEF=""
PLATFORM_BRIEF=""
PUSH_REMOTE=""

while [ $# -gt 0 ]; do
  case "$1" in
    --session)
      SESSION_NAME="${2:-}"
      shift 2
      ;;
    --base-ref)
      BASE_REF="${2:-}"
      shift 2
      ;;
    --refresh)
      REFRESH=1
      shift
      ;;
    --no-refresh)
      REFRESH=0
      shift
      ;;
    --force-refresh)
      REFRESH=1
      FORCE_REFRESH=1
      shift
      ;;
    --search)
      WORKER_SEARCH=1
      shift
      ;;
    --no-search)
      WORKER_SEARCH=0
      shift
      ;;
    --execution-mode)
      WORKER_EXECUTION_MODE="${2:-}"
      shift 2
      ;;
    --sandbox)
      WORKER_SANDBOX_MODE="${2:-}"
      shift 2
      ;;
    --approval)
      WORKER_APPROVAL_POLICY="${2:-}"
      shift 2
      ;;
    --bypass-sandbox)
      WORKER_EXECUTION_MODE="bypass"
      shift
      ;;
    --push-remote)
      PUSH_REMOTE="${2:-}"
      shift 2
      ;;
    --ui-brief)
      UI_BRIEF="${2:-}"
      shift 2
      ;;
    --domain-brief)
      DOMAIN_BRIEF="${2:-}"
      shift 2
      ;;
    --platform-brief)
      PLATFORM_BRIEF="${2:-}"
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
BASE_REF="$(codex_resolve_base_ref "$ROOT" "$BASE_REF")"
UI_BRIEF="${UI_BRIEF:-$ROOT/.codex/briefs/001-ui-app-shell.md}"
DOMAIN_BRIEF="${DOMAIN_BRIEF:-$ROOT/.codex/briefs/002-domain-models.md}"
PLATFORM_BRIEF="${PLATFORM_BRIEF:-$ROOT/.codex/briefs/003-platform-foundation.md}"

ensure_session() {
  "$ROOT/scripts/codex/bootstrap-tmux.sh" --session "$SESSION_NAME" >/dev/null
}

ensure_worktree() {
  local branch="$1"
  local path="$2"
  local args=(
    "$ROOT/scripts/codex/prepare-worktree.sh"
    --branch "$branch"
    --path "$path"
    --base-ref "$BASE_REF"
  )

  if [ "$REFRESH" -eq 1 ]; then
    args+=(--refresh)
  fi

  if [ "$FORCE_REFRESH" -eq 1 ]; then
    args+=(--force-clean)
  fi

  "${args[@]}" >/dev/null
}

send_worker() {
  local window="$1"
  local task="$2"
  local worktree="$3"
  local brief="$4"
  local args
  local cmd

  args=(
    env
    "CODEX_WORKER_EXECUTION_MODE=$WORKER_EXECUTION_MODE"
    "CODEX_WORKER_SANDBOX_MODE=$WORKER_SANDBOX_MODE"
    "CODEX_WORKER_APPROVAL_POLICY=$WORKER_APPROVAL_POLICY"
    "$ROOT/scripts/codex/run-worker.sh"
    --task "$task"
    --worktree "$worktree"
    --brief "$brief"
    --base-ref "$BASE_REF"
  )

  if codex_is_truthy "$WORKER_SEARCH"; then
    args+=(--search)
  else
    args+=(--no-search)
  fi

  printf -v cmd '%q ' "${args[@]}"
  tmux send-keys -t "$SESSION_NAME:$window" C-c
  tmux send-keys -t "$SESSION_NAME:$window" "cd \"$ROOT\"" C-m
  tmux send-keys -t "$SESSION_NAME:$window" "$cmd" C-m
}

ensure_session

UI_WORKTREE="$(dirname "$ROOT")/$(basename "$ROOT")-wt-ui-shell"
DOMAIN_WORKTREE="$(dirname "$ROOT")/$(basename "$ROOT")-wt-domain-models"
PLATFORM_WORKTREE="$(dirname "$ROOT")/$(basename "$ROOT")-wt-platform-foundation"

ensure_worktree "worker/ui-app-shell" "$UI_WORKTREE"
ensure_worktree "worker/domain-models" "$DOMAIN_WORKTREE"
ensure_worktree "worker/platform-foundation" "$PLATFORM_WORKTREE"

if [ -n "$PUSH_REMOTE" ]; then
  "$ROOT/scripts/gitlab/push-active-branches.sh" --remote "$PUSH_REMOTE"
fi

send_worker "ui" "ui-app-shell" "$UI_WORKTREE" "$UI_BRIEF"
send_worker "domain" "domain-models" "$DOMAIN_WORKTREE" "$DOMAIN_BRIEF"
send_worker "platform" "platform-foundation" "$PLATFORM_WORKTREE" "$PLATFORM_BRIEF"

cat <<EOF
Implementation swarm launched in tmux session "$SESSION_NAME".

Base ref: $BASE_REF
Refresh worktrees: $REFRESH
Force refresh: $FORCE_REFRESH
Worker execution mode: $WORKER_EXECUTION_MODE
Worker approval: $WORKER_APPROVAL_POLICY
Worker sandbox: $WORKER_SANDBOX_MODE
Worker search: $WORKER_SEARCH
Push remote: ${PUSH_REMOTE:-<none>}

Windows:
- control: attended orchestrator
- ui: ui-app-shell worker
- domain: domain-models worker
- platform: platform-foundation worker
- review: manual review and promotion

Attach with:
tmux attach -t $SESSION_NAME
EOF
