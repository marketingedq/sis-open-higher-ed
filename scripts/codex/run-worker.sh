#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  run-worker.sh --task TASK --worktree PATH --brief FILE [--search]

Example:
  ./scripts/codex/run-worker.sh \
    --task admissions-ui \
    --worktree /home/el/PLAYS/SIS-wt-ui \
    --brief .codex/briefs/TEMPLATE.md \
    --search
EOF
}

TASK_NAME=""
WORKTREE_PATH=""
BRIEF_PATH=""
SEARCH_ENABLED=0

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
    --search)
      SEARCH_ENABLED=1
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

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [ -z "$ROOT" ]; then
  echo "run-worker.sh must be launched from inside the SIS git repository." >&2
  exit 1
fi

if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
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

TASK_SLUG="$(
  printf '%s' "$TASK_NAME" |
    tr '[:upper:]' '[:lower:]' |
    tr -cs 'a-z0-9._-' '-'
)"
RUN_STAMP="$(date +%Y%m%d-%H%M%S)"
RUN_DIR="$ROOT/.codex/runs/${RUN_STAMP}-${TASK_SLUG}"

mkdir -p "$RUN_DIR"

WORKTREE_ABS="$(cd "$WORKTREE_PATH" && pwd)"
BRIEF_ABS="$(cd "$(dirname "$BRIEF_PATH")" && pwd)/$(basename "$BRIEF_PATH")"

{
  printf 'task=%s\n' "$TASK_NAME"
  printf 'worktree=%s\n' "$WORKTREE_ABS"
  printf 'brief=%s\n' "$BRIEF_ABS"
  printf 'search=%s\n' "$SEARCH_ENABLED"
} > "$RUN_DIR/metadata.env"

CMD=(
  codex
  --config
  sandbox_workspace_write.network_access=true
  -a
  never
)

if [ "$SEARCH_ENABLED" -eq 1 ]; then
  CMD+=(--search)
fi

CMD+=(
  exec
  --sandbox
  workspace-write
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
printf 'Run log: %s\n' "$RUN_DIR/events.jsonl"

"${CMD[@]}" < "$BRIEF_ABS" | tee "$RUN_DIR/events.jsonl"
