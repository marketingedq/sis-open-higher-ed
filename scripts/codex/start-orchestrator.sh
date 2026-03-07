#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

exec codex \
  --config sandbox_workspace_write.network_access=true \
  -a on-request \
  --search \
  --no-alt-screen \
  --sandbox workspace-write \
  -C "$ROOT" \
  "$@"
