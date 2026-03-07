# SIS/OPEN

AI-native open-source higher-ed admissions and enrollment operating system.

This repo is now oriented around a specific wedge: mid-market colleges and universities that need a better admissions-to-enrollment system before they are ready to replace the entire Ellucian or Workday-class stack.

## Product thesis

- Start with admissions-to-enrollment, not the full SIS.
- Beat incumbents on operator UX, applicant completion, and clerical automation.
- Keep AI constrained to auditable copilot behavior with human approval.
- Use stable data contracts so the wedge can expand into advising, registrar, and the broader SIS later.

More detail:
- [Product strategy](./docs/product-strategy.md)
- [Initiative roadmap](./docs/initiative-roadmap.md)
- [Backend domain validation](./docs/backend-domain-validation.md)
- [Admissions application service](./docs/admissions-application-service.md)
- [Student lifecycle and market parity](./docs/student-lifecycle-parity.md)
- [Procurement readiness](./docs/procurement-readiness.md)
- [Codex and tmux operating model](./docs/codex-ops.md)

## Current prototype

The React app now presents:

- `Applicant Portal`: the student-facing flow from submission through enrollment activation
- `Admissions Cockpit`: the staff-facing queue, review, routing, and approval surface
- `Validated flow state`: queue priority, activation gates, and operational readiness from the admissions model
- `Application service seam`: an API-shaped local boundary over records, queues, summaries, and guarded stage actions
- `Lightweight persistence`: in-memory and JSON-backed repository adapters for local and pilot deployments
- `End-to-end flow checks`: JSON-backed tests that exercise service, persistence, and guarded stage advancement together
- `Theme controls`: institution-selectable palettes with user-level overrides
- `AI guardrails`: source-linked outputs, human approval, fallback queues, and auditability
- `Builder loop`: the tmux plus long-running Codex operating model used to scale work

## Local development

```bash
npm install
npm run dev
```

Other useful commands:

```bash
npm run lint
npm run test
npm run test:e2e
npm run build
npm run validate
npm run codex:status
npm run codex:orchestrator
npm run codex:tmux
npm run codex:swarm
npm run gitlab:create -- --help
npm run gitlab:push -- --help
npm run gitlab:sync -- --help
```

## Repo layout

```text
.
├── .codex/
│   ├── briefs/
│   └── runs/
├── docs/
├── scripts/codex/
└── src/
```

- `.codex/briefs/` stores reusable worker briefs.
- `.codex/runs/` stores unattended worker logs and final summaries.
- `scripts/codex/` contains helper scripts for orchestrator, workers, worktrees, and tmux bootstrapping.
- `src/` contains the higher-ed admissions product prototype.

## Unattended Codex workflow

The intended operating model is:

1. Keep one attended orchestrator in the main repo.
2. Create one Git worktree per unattended worker.
3. Give each worker a bounded brief.
4. Let workers code in isolation.
5. Review and promote changes manually.

Important: `git worktree` requires at least one commit on `main`. This repo is initialized as Git, but if `HEAD` does not exist yet, create the first commit before using `prepare-worktree.sh`.

### Orchestrator

```bash
./scripts/codex/start-orchestrator.sh
```

This starts an interactive Codex session in `/home/el/PLAYS/SIS` with:

- default `bypass` execution mode in this environment to avoid the local `bwrap` failure
- live web search enabled
- inline terminal mode for better tmux behavior
- human approval available when sandbox execution mode is selected

### tmux bootstrap

```bash
./scripts/codex/bootstrap-tmux.sh
```

This creates a `tmux` session with:

- `control`
- `ui`
- `platform`
- `domain`
- `review`

The `control` window launches the orchestrator automatically.

### Check the current swarm state

```bash
./scripts/codex/swarm-status.sh
```

This reports:

- `HEAD`
- `origin` status
- active worktrees
- latest run artifact symlinks
- tmux session window state

### Launch the default implementation swarm

```bash
./scripts/codex/launch-implementation-swarm.sh
```

This refreshes worker worktrees from `main` by default and starts unattended Codex runs in:

- `ui`
- `domain`
- `platform`

Each worker writes artifacts to `.codex/runs/` for later review.

If `origin` already exists and you want GitLab visibility immediately:

```bash
./scripts/codex/launch-implementation-swarm.sh --push-remote origin
```

### Create a worker worktree

```bash
./scripts/codex/prepare-worktree.sh --branch admissions-ui
```

Default target path:

```text
/home/el/PLAYS/SIS-wt-admissions-ui
```

### Launch an unattended worker

```bash
./scripts/codex/run-worker.sh \
  --task admissions-ui \
  --worktree /home/el/PLAYS/SIS-wt-admissions-ui \
  --brief .codex/briefs/TEMPLATE.md \
  --search
```

The worker command it wraps is:

```bash
codex --dangerously-bypass-approvals-and-sandbox exec \
  -C "$WORKTREE" \
  --json \
  -o "$RUN_DIR/final.md" \
  -
```

This is deliberate:

- `bypass` is the current stable unattended mode in this local environment
- `--json` and `-o` preserve artifacts for review
- `--search` is optional and should be used only when the task needs external truth
- switch to `--execution-mode sandbox` only when the local sandbox runtime is healthy

## GitLab status

The local repo is initialized and committed on `main`, but no GitLab remote exists yet in this environment.

Current blocker:

- no GitLab CLI
- no GitLab API token in environment
- no loaded SSH identity for GitLab

Once credentials are available, the repo is ready to add `origin` and push immediately.

### Create the GitLab project when credentials are available

```bash
GITLAB_TOKEN=... ./scripts/gitlab/create-repo.sh \
  --namespace-id <gitlab_namespace_id> \
  --name sis-open-higher-ed
```

Then push the current `main` branch:

```bash
./scripts/gitlab/push-origin.sh --remote-url <ssh_or_https_repo_url>
```

Push the default active branches to GitLab:

```bash
./scripts/gitlab/push-active-branches.sh
```

## Next implementation targets

- Break the prototype into real route-level screens backed by the admissions validation model.
- Add HTTP API handlers on top of the application service layer.
- Replace JSON persistence with pluggable durable storage once pilot requirements justify it.
- Add coexistence sync points for incumbent SIS and ERP systems.
- Wire GitLab remotes into the worker branch promotion loop once credentials exist.
