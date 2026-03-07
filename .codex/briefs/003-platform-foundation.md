# Worker Brief

## Objective
- Add a backend-ready application service layer for the admissions wedge so future UI and API work can consume validated reads, queue queries, and stage actions through one boundary.

## Why It Matters
- The domain model now exists, but the app still needs a clean service boundary before a real backend arrives. This layer should become the seam between UI and future persistence or API code.

## Allowed Paths
- `docs/`
- `src/services/`
- `src/data/`
- `src/lib/`

## Forbidden Paths
- `scripts/codex/`
- `.codex/runs/`
- `src/domain/`
- `src/App.jsx`
- `src/App.css`
- `package-lock.json`

## Required Deliverables
- Introduce a small application service boundary for admissions records, summaries, queue views, and safe stage advancement.
- Keep the service layer pure local code; do not introduce a server framework.
- Document how the UI or future API handlers should consume this layer.
- Avoid speculative enterprise complexity that is not yet implementable.

## Validation
- `npm run validate`

## Stop Conditions
- Stop if the task requires installing new infrastructure or services.
- Stop if the task expands into CI/CD or deployment configuration.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
