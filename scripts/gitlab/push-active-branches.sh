#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  push-active-branches.sh [--remote NAME] [--branch NAME ...]

Options:
  --remote NAME   Remote to push to (default: origin)
  --branch NAME   Branch to push. Repeat to override the default branch set.
  -h, --help      Show this help text

Defaults:
  main
  worker/ui-app-shell
  worker/domain-models
  worker/platform-foundation
EOF
}

REMOTE_NAME="origin"
BRANCHES=()

while [ $# -gt 0 ]; do
  case "$1" in
    --remote)
      REMOTE_NAME="${2:-}"
      shift 2
      ;;
    --branch)
      BRANCHES+=("${2:-}")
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

if [ "${#BRANCHES[@]}" -eq 0 ]; then
  BRANCHES=(
    main
    worker/ui-app-shell
    worker/domain-models
    worker/platform-foundation
  )
fi

if ! git remote get-url "$REMOTE_NAME" >/dev/null 2>&1; then
  echo "Remote \"$REMOTE_NAME\" is not configured." >&2
  exit 1
fi

for branch in "${BRANCHES[@]}"; do
  if git show-ref --verify --quiet "refs/heads/$branch"; then
    printf 'Pushing %s to %s\n' "$branch" "$REMOTE_NAME"
    git push -u "$REMOTE_NAME" "$branch"
  else
    printf 'Skipping missing local branch: %s\n' "$branch"
  fi
done
