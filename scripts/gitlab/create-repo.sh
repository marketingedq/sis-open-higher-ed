#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  create-repo.sh --namespace-id ID --name NAME [--path PATH] [--default-branch main]

Required environment:
  GITLAB_TOKEN   Personal access token with api scope

Example:
  GITLAB_TOKEN=... ./scripts/gitlab/create-repo.sh \
    --namespace-id 123456 \
    --name sis-open-higher-ed
EOF
}

NAMESPACE_ID=""
REPO_NAME=""
REPO_PATH=""
DEFAULT_BRANCH="main"

while [ $# -gt 0 ]; do
  case "$1" in
    --namespace-id)
      NAMESPACE_ID="${2:-}"
      shift 2
      ;;
    --name)
      REPO_NAME="${2:-}"
      shift 2
      ;;
    --path)
      REPO_PATH="${2:-}"
      shift 2
      ;;
    --default-branch)
      DEFAULT_BRANCH="${2:-}"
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

if [ -z "${GITLAB_TOKEN:-}" ]; then
  echo "GITLAB_TOKEN is required." >&2
  exit 1
fi

if [ -z "$NAMESPACE_ID" ] || [ -z "$REPO_NAME" ]; then
  usage >&2
  exit 1
fi

if [ -z "$REPO_PATH" ]; then
  REPO_PATH="$(
    printf '%s' "$REPO_NAME" |
      tr '[:upper:]' '[:lower:]' |
      tr -cs 'a-z0-9._-' '-'
  )"
fi

API_RESPONSE="$(
  curl --silent --show-error --fail \
    --header "PRIVATE-TOKEN: $GITLAB_TOKEN" \
    --data-urlencode "name=$REPO_NAME" \
    --data-urlencode "path=$REPO_PATH" \
    --data-urlencode "namespace_id=$NAMESPACE_ID" \
    --data-urlencode "default_branch=$DEFAULT_BRANCH" \
    --data-urlencode "visibility=private" \
    https://gitlab.com/api/v4/projects
)"

HTTP_URL="$(printf '%s' "$API_RESPONSE" | jq -r '.http_url_to_repo')"
SSH_URL="$(printf '%s' "$API_RESPONSE" | jq -r '.ssh_url_to_repo')"
WEB_URL="$(printf '%s' "$API_RESPONSE" | jq -r '.web_url')"

printf 'Created GitLab project.\n'
printf 'Web: %s\n' "$WEB_URL"
printf 'SSH: %s\n' "$SSH_URL"
printf 'HTTP: %s\n' "$HTTP_URL"
