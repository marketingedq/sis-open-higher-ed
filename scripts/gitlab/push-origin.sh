#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  push-origin.sh --remote-url URL [--branch main]

Example:
  ./scripts/gitlab/push-origin.sh --remote-url git@gitlab.com:group/sis-open-higher-ed.git
EOF
}

REMOTE_URL=""
BRANCH_NAME="main"

while [ $# -gt 0 ]; do
  case "$1" in
    --remote-url)
      REMOTE_URL="${2:-}"
      shift 2
      ;;
    --branch)
      BRANCH_NAME="${2:-}"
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

if [ -z "$REMOTE_URL" ]; then
  usage >&2
  exit 1
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

git push -u origin "$BRANCH_NAME"
