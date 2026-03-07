# Codex and tmux Operating Model

## Goal

Use Codex as a persistent engineering system, not a one-off prompt tool.

The operating model is:

- one attended orchestrator
- many isolated workers
- one branch or worktree per worker
- explicit review and promotion gates

## Session layout

Bootstrap a tmux session:

```bash
./scripts/codex/bootstrap-tmux.sh
```

Expected windows:

- `control`: attended orchestrator session in the main repo
- `ui`: worker shell or worktree for frontend tasks
- `platform`: worker shell or worktree for backend and infrastructure tasks
- `domain`: worker shell or worktree for schema, workflow, and product logic tasks
- `review`: diff inspection, test results, and promotion work

## Orchestrator responsibilities

The orchestrator should own:

- planning and decomposition
- worker brief creation
- progress checks
- review of worker outputs
- merge or promotion decisions

It should not do everything itself once tasks can be delegated cleanly.

## Worker responsibilities

Each worker gets:

- one brief
- one worktree
- one branch
- a bounded path scope
- a concrete validation checklist

Each worker must stop if:

- the brief is no longer accurate
- the work expands beyond the assigned scope
- product or architecture decisions are missing
- repo state conflicts with the brief

## Scripts

### Start the orchestrator

```bash
./scripts/codex/start-orchestrator.sh
```

Default behavior in this environment:

- execution mode: `bypass`
- search: enabled
- sandbox mode: only used when `CODEX_ORCHESTRATOR_EXECUTION_MODE=sandbox`

Reason:

- local unattended sandbox runs hit `bwrap: setting up uid map: Permission denied`
- the scripts now default to the execution mode that actually keeps long-running sessions alive here

### Prepare a worker worktree

```bash
./scripts/codex/prepare-worktree.sh --branch admissions-ui
```

This defaults to a sibling path such as:

```text
/home/el/PLAYS/SIS-wt-admissions-ui
```

Note: `git worktree add` requires the repo to have an initial commit.

### Run an unattended worker

```bash
./scripts/codex/run-worker.sh \
  --task admissions-ui \
  --worktree /home/el/PLAYS/SIS-wt-admissions-ui \
  --brief .codex/briefs/TEMPLATE.md
```

Optional:

- add `--search` when the worker needs live web access
- add `--execution-mode sandbox` only when the local sandbox runtime is healthy

### Launch the default implementation swarm

```bash
./scripts/codex/launch-implementation-swarm.sh
```

This script:

- ensures the tmux session exists
- refreshes three worker worktrees from current `main` by default
- launches unattended workers in the `ui`, `domain`, and `platform` windows
- leaves the `control` and `review` windows available for orchestration and inspection

Useful variants:

```bash
./scripts/codex/launch-implementation-swarm.sh --no-refresh
./scripts/codex/launch-implementation-swarm.sh --force-refresh
./scripts/codex/launch-implementation-swarm.sh --search
./scripts/codex/launch-implementation-swarm.sh --push-remote origin
```

### Inspect the swarm

```bash
./scripts/codex/swarm-status.sh
```

Use this to confirm:

- the current `HEAD`
- whether `origin` exists
- which worktrees are active
- which `latest-*` run artifacts exist
- whether the `tmux` session is still alive

## Why the worker command avoids `--full-auto`

For unattended workers, the important requirement is deterministic no-human approval mode.

Use:

```bash
codex --dangerously-bypass-approvals-and-sandbox exec ...
```

Do not rely on:

```bash
codex exec --full-auto ...
```

`--full-auto` implies a lower-friction interactive mode, not the clearest unattended contract.

When the local sandbox runtime is healthy again, the wrapper supports:

```bash
./scripts/codex/run-worker.sh --execution-mode sandbox
```

## Output contract

Every unattended run should leave:

- `.codex/runs/<timestamp>-<task>/events.jsonl`
- `.codex/runs/<timestamp>-<task>/final.md`
- `.codex/runs/<timestamp>-<task>/metadata.env`

That gives the orchestrator enough material to inspect what happened before touching mainline.

## GitLab handoff

The repo can be published once credentials exist:

```bash
GITLAB_TOKEN=... ./scripts/gitlab/create-repo.sh \
  --namespace-id <gitlab_namespace_id> \
  --name sis-open-higher-ed
./scripts/gitlab/push-origin.sh --remote-url <repo_url>
./scripts/gitlab/push-active-branches.sh
```

Recommended branch sync policy:

- push `main` only after validation and review
- push worker branches whenever you want GitLab visibility into unattended progress
- keep worker branches disposable; refresh them from `main` once a slice is merged
