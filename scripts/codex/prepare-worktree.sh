#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  prepare-worktree.sh --branch BRANCH [--path TARGET]

Example:
  ./scripts/codex/prepare-worktree.sh --branch admissions-ui
EOF
}

BRANCH_NAME=""
TARGET_PATH=""

while [ $# -gt 0 ]; do
  case "$1" in
    --branch)
      BRANCH_NAME="${2:-}"
      shift 2
      ;;
    --path)
      TARGET_PATH="${2:-}"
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

if [ -z "$BRANCH_NAME" ]; then
  usage >&2
  exit 1
fi

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [ -z "$ROOT" ]; then
  echo "prepare-worktree.sh must be launched from inside the SIS git repository." >&2
  exit 1
fi

if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  echo "Create the first commit before adding worker worktrees." >&2
  exit 1
fi

BRANCH_SLUG="$(
  printf '%s' "$BRANCH_NAME" |
    tr '[:upper:]' '[:lower:]' |
    tr -cs 'a-z0-9._-' '-'
)"

if [ -z "$TARGET_PATH" ]; then
  TARGET_PATH="$(dirname "$ROOT")/$(basename "$ROOT")-wt-${BRANCH_SLUG}"
fi

git worktree add -b "$BRANCH_NAME" "$TARGET_PATH" HEAD

printf 'Created worktree: %s\n' "$TARGET_PATH"
printf 'Branch: %s\n' "$BRANCH_NAME"
