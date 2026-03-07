# Worker Brief

## Objective
- Build on the admissions API seam with framework-agnostic command endpoints for operational record editing and lightweight concurrency-safe JSON handling.

## Why It Matters
- The service and API seams now expose reads, stage advancement, and dataset management. The next step is to support real operator edits and keep the JSON-backed path safe enough for multi-step local workflows.

## Allowed Paths
- `docs/`
- `src/api/`
- `src/services/`
- `src/data/`
- `src/lib/`
- `test/`

## Forbidden Paths
- `scripts/codex/`
- `.codex/runs/`
- `src/domain/`
- `src/App.jsx`
- `src/App.css`
- `package-lock.json`

## Required Deliverables
- Add or extend service/API command handlers for operational record edits that already fit the merged domain model.
- Improve JSON-backed safety where it cleanly helps local or pilot multi-step flows, such as version metadata or safer snapshot handling.
- Keep the implementation framework-agnostic; do not introduce a server framework.
- Document how UI or future API handlers should consume the new layer.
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
