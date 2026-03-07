#!/usr/bin/env bash

codex_root() {
  cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd
}

codex_repo_root_or_die() {
  local root

  root="$(git rev-parse --show-toplevel 2>/dev/null || true)"
  if [ -z "$root" ]; then
    echo "This command must be launched from inside the SIS git repository." >&2
    exit 1
  fi

  printf '%s\n' "$root"
}

codex_resolve_base_ref() {
  local root="$1"
  local requested="${2:-}"

  if [ -n "$requested" ]; then
    if ! git -C "$root" rev-parse --verify "${requested}^{commit}" >/dev/null 2>&1; then
      echo "Base ref does not resolve to a commit: $requested" >&2
      exit 1
    fi
    printf '%s\n' "$requested"
    return 0
  fi

  if git -C "$root" show-ref --verify --quiet refs/heads/main; then
    printf 'main\n'
    return 0
  fi

  if git -C "$root" rev-parse --verify HEAD >/dev/null 2>&1; then
    printf 'HEAD\n'
    return 0
  fi

  echo "Create the first commit before preparing worktrees or launching workers." >&2
  exit 1
}

codex_slugify() {
  printf '%s' "${1:-}" |
    tr '[:upper:]' '[:lower:]' |
    tr -cs 'a-z0-9._-' '-'
}

codex_is_truthy() {
  case "${1:-}" in
    1|true|TRUE|yes|YES|on|ON)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

codex_abs_path() {
  local path="$1"

  if [ -d "$path" ]; then
    cd "$path" && pwd
  else
    printf '%s/%s\n' "$(cd "$(dirname "$path")" && pwd)" "$(basename "$path")"
  fi
}

codex_worktree_registered() {
  local root="$1"
  local target="$2"
  local target_abs

  target_abs="$(codex_abs_path "$target")"
  git -C "$root" worktree list --porcelain | grep -Fqx "worktree $target_abs"
}

codex_worktree_is_clean() {
  local path="$1"

  [ -z "$(git -C "$path" status --porcelain --untracked-files=normal)" ]
}
