#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# Default to the current full-access environment so tmux orchestration does not
# trip the local bwrap sandbox. Override these env vars to opt back into a more
# restrictive mode when needed.
APPROVAL_POLICY="${CODEX_ORCHESTRATOR_APPROVAL_POLICY:-on-request}"
SEARCH_ENABLED="${CODEX_ORCHESTRATOR_SEARCH:-1}"
EXECUTION_MODE="${CODEX_ORCHESTRATOR_EXECUTION_MODE:-bypass}"
SANDBOX_MODE="${CODEX_ORCHESTRATOR_SANDBOX_MODE:-danger-full-access}"

CMD=(
  codex
  --no-alt-screen
  -C
  "$ROOT"
)

case "$SEARCH_ENABLED" in
  1|true|TRUE|yes|YES|on|ON)
    CMD+=(--search)
    ;;
esac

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
    echo "Unsupported CODEX_ORCHESTRATOR_EXECUTION_MODE: $EXECUTION_MODE" >&2
    echo "Expected one of: bypass, sandbox" >&2
    exit 1
    ;;
esac

exec "${CMD[@]}" "$@"
