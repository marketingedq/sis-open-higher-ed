#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./common.sh
source "$SCRIPT_DIR/common.sh"

usage() {
  cat <<'EOF'
Usage:
  run-worker.sh --task TASK --worktree PATH --brief FILE [options]

Options:
  --task TASK             Logical worker name used in run artifacts.
  --worktree PATH         Existing worktree path for the worker.
  --brief FILE            Prompt file passed to `codex exec`.
  --base-ref REF          Base ref recorded in run metadata.
  --search                Enable web search for this worker.
  --no-search             Disable web search for this worker.
  --execution-mode MODE   `bypass` or `sandbox` (default: bypass).
  --sandbox MODE          Codex sandbox mode. Defaults to danger-full-access.
  --approval POLICY       Codex approval policy. Defaults to never.
  --bypass-sandbox        Alias for --execution-mode bypass.
  -h, --help              Show this help text.

Environment:
  CODEX_WORKER_EXECUTION_MODE   Default execution mode (default: bypass)
  CODEX_WORKER_SANDBOX_MODE     Default sandbox mode (default: danger-full-access)
  CODEX_WORKER_APPROVAL_POLICY  Default approval policy (default: never)
  CODEX_WORKER_SEARCH           Set to 1/true/yes/on to enable search by default

Examples:
  ./scripts/codex/run-worker.sh \
    --task admissions-ui \
    --worktree /home/el/PLAYS/SIS-wt-ui \
    --brief .codex/briefs/001-ui-app-shell.md

  ./scripts/codex/run-worker.sh \
    --task domain-models \
    --worktree /home/el/PLAYS/SIS-wt-domain-models \
    --brief .codex/briefs/002-domain-models.md \
    --search \
    --sandbox danger-full-access
EOF
}

TASK_NAME=""
WORKTREE_PATH=""
BRIEF_PATH=""
BASE_REF=""
SEARCH_ENABLED="${CODEX_WORKER_SEARCH:-0}"
EXECUTION_MODE="${CODEX_WORKER_EXECUTION_MODE:-bypass}"
SANDBOX_MODE="${CODEX_WORKER_SANDBOX_MODE:-danger-full-access}"
APPROVAL_POLICY="${CODEX_WORKER_APPROVAL_POLICY:-never}"

while [ $# -gt 0 ]; do
  case "$1" in
    --task)
      TASK_NAME="${2:-}"
      shift 2
      ;;
    --worktree)
      WORKTREE_PATH="${2:-}"
      shift 2
      ;;
    --brief)
      BRIEF_PATH="${2:-}"
      shift 2
      ;;
    --base-ref)
      BASE_REF="${2:-}"
      shift 2
      ;;
    --search)
      SEARCH_ENABLED=1
      shift
      ;;
    --no-search)
      SEARCH_ENABLED=0
      shift
      ;;
    --execution-mode)
      EXECUTION_MODE="${2:-}"
      shift 2
      ;;
    --sandbox)
      SANDBOX_MODE="${2:-}"
      shift 2
      ;;
    --approval)
      APPROVAL_POLICY="${2:-}"
      shift 2
      ;;
    --bypass-sandbox)
      EXECUTION_MODE="bypass"
      shift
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

if [ -z "$TASK_NAME" ] || [ -z "$WORKTREE_PATH" ] || [ -z "$BRIEF_PATH" ]; then
  usage >&2
  exit 1
fi

ROOT="$(codex_repo_root_or_die)"

if ! git -C "$ROOT" rev-parse --verify HEAD >/dev/null 2>&1; then
  echo "Create the first commit before launching unattended workers from separate worktrees." >&2
  exit 1
fi

if [ ! -d "$WORKTREE_PATH" ]; then
  echo "Worktree path does not exist: $WORKTREE_PATH" >&2
  exit 1
fi

if [ ! -f "$BRIEF_PATH" ]; then
  echo "Brief file does not exist: $BRIEF_PATH" >&2
  exit 1
fi

TASK_SLUG="$(codex_slugify "$TASK_NAME")"
RUN_STAMP="$(date +%Y%m%d-%H%M%S)"
RUN_DIR="$ROOT/.codex/runs/${RUN_STAMP}-${TASK_SLUG}"
WORKTREE_ABS="$(codex_abs_path "$WORKTREE_PATH")"
BRIEF_ABS="$(codex_abs_path "$BRIEF_PATH")"

mkdir -p "$RUN_DIR"

{
  printf 'task=%s\n' "$TASK_NAME"
  printf 'worktree=%s\n' "$WORKTREE_ABS"
  printf 'brief=%s\n' "$BRIEF_ABS"
  printf 'base_ref=%s\n' "$BASE_REF"
  printf 'search=%s\n' "$SEARCH_ENABLED"
  printf 'execution_mode=%s\n' "$EXECUTION_MODE"
  printf 'approval_policy=%s\n' "$APPROVAL_POLICY"
  printf 'sandbox_mode=%s\n' "$SANDBOX_MODE"
} > "$RUN_DIR/metadata.env"

ln -sfn "$RUN_DIR" "$ROOT/.codex/runs/latest-$TASK_SLUG"

CMD=(
  codex
)

if codex_is_truthy "$SEARCH_ENABLED"; then
  CMD+=(--search)
fi

case "$EXECUTION_MODE" in
  bypass)
    CMD+=(--dangerously-bypass-approvals-and-sandbox)
    ;;
  sandbox)
    CMD+=(
      -a
      "$APPROVAL_POLICY"
    )
    CMD+=(--sandbox "$SANDBOX_MODE")
    ;;
  *)
    echo "Unsupported execution mode: $EXECUTION_MODE" >&2
    echo "Expected one of: bypass, sandbox" >&2
    exit 1
    ;;
esac

CMD+=(
  exec
  -C
  "$WORKTREE_ABS"
  --json
  -o
  "$RUN_DIR/final.md"
  -
)

printf 'Launching worker "%s"\n' "$TASK_NAME"
printf 'Worktree: %s\n' "$WORKTREE_ABS"
printf 'Brief: %s\n' "$BRIEF_ABS"
printf 'Base ref: %s\n' "${BASE_REF:-<unspecified>}"
printf 'Execution mode: %s\n' "$EXECUTION_MODE"
printf 'Approval: %s\n' "$APPROVAL_POLICY"
printf 'Sandbox: %s\n' "$SANDBOX_MODE"
printf 'Search: %s\n' "$SEARCH_ENABLED"
printf 'Run log: %s\n' "$RUN_DIR/events.jsonl"

"${CMD[@]}" < "$BRIEF_ABS" | tee "$RUN_DIR/events.jsonl"
