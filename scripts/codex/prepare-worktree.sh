#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./common.sh
source "$SCRIPT_DIR/common.sh"

usage() {
  cat <<'EOF'
Usage:
  prepare-worktree.sh --branch BRANCH [options]

Options:
  --branch BRANCH       Worker branch name to create or reset.
  --path TARGET         Target worktree path. Defaults to ../<repo>-wt-<branch>.
  --base-ref REF        Commit-ish used to seed or refresh the worktree.
                        Defaults to main when available, otherwise HEAD.
  --refresh             Recreate the worktree from the latest base ref.
  --force-clean         Allow refresh to discard an existing clean/dirty worker worktree.
  -h, --help            Show this help text.

Examples:
  ./scripts/codex/prepare-worktree.sh --branch worker/ui-app-shell
  ./scripts/codex/prepare-worktree.sh --branch worker/ui-app-shell --refresh --base-ref main
EOF
}

BRANCH_NAME=""
TARGET_PATH=""
BASE_REF=""
REFRESH=0
FORCE_CLEAN=0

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
    --base-ref)
      BASE_REF="${2:-}"
      shift 2
      ;;
    --refresh)
      REFRESH=1
      shift
      ;;
    --force-clean)
      FORCE_CLEAN=1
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

if [ -z "$BRANCH_NAME" ]; then
  usage >&2
  exit 1
fi

ROOT="$(codex_repo_root_or_die)"
BASE_REF="$(codex_resolve_base_ref "$ROOT" "$BASE_REF")"
BRANCH_SLUG="$(codex_slugify "$BRANCH_NAME")"

if [ -z "$TARGET_PATH" ]; then
  TARGET_PATH="$(dirname "$ROOT")/$(basename "$ROOT")-wt-${BRANCH_SLUG}"
fi

TARGET_ABS="$(codex_abs_path "$TARGET_PATH")"

existing_branch_path="$(
  git -C "$ROOT" worktree list --porcelain |
    awk -v branch="refs/heads/$BRANCH_NAME" '
      /^worktree / { path = substr($0, 10) }
      /^branch / && $2 == branch { print path }
    '
)"

if [ -n "$existing_branch_path" ] && [ "$existing_branch_path" != "$TARGET_ABS" ]; then
  echo "Branch $BRANCH_NAME is already checked out at $existing_branch_path" >&2
  echo "Choose a different branch or refresh that worktree directly." >&2
  exit 1
fi

if codex_worktree_registered "$ROOT" "$TARGET_ABS"; then
  if [ "$REFRESH" -eq 0 ]; then
    printf 'Worktree already exists: %s\n' "$TARGET_ABS"
    printf 'Branch: %s\n' "$BRANCH_NAME"
    printf 'Base ref: %s\n' "$BASE_REF"
    exit 0
  fi

  if ! codex_worktree_is_clean "$TARGET_ABS" && [ "$FORCE_CLEAN" -eq 0 ]; then
    echo "Refusing to refresh dirty worktree without --force-clean: $TARGET_ABS" >&2
    exit 1
  fi

  if [ "$FORCE_CLEAN" -eq 1 ]; then
    git -C "$ROOT" worktree remove --force "$TARGET_ABS"
  else
    git -C "$ROOT" worktree remove "$TARGET_ABS"
  fi
elif [ -e "$TARGET_ABS" ] && [ -n "$(find "$TARGET_ABS" -mindepth 1 -maxdepth 1 -print -quit 2>/dev/null || true)" ]; then
  echo "Target path exists and is not an empty or registered worktree: $TARGET_ABS" >&2
  exit 1
fi

mkdir -p "$(dirname "$TARGET_ABS")"
git -C "$ROOT" worktree add --force -B "$BRANCH_NAME" "$TARGET_ABS" "$BASE_REF"

printf 'Prepared worktree: %s\n' "$TARGET_ABS"
printf 'Branch: %s\n' "$BRANCH_NAME"
printf 'Base ref: %s\n' "$BASE_REF"
printf 'HEAD: %s\n' "$(git -C "$TARGET_ABS" rev-parse --short HEAD)"
