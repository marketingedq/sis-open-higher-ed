# Worker Brief

## Objective
- Add a lightweight API-facing layer and JSON management helpers for the admissions wedge so future HTTP handlers and import/export flows can sit cleanly on top of the service boundary.

## Why It Matters
- The service and JSON persistence seams now exist. The next step is to expose them through a thin API-oriented layer and lightweight data-management utilities without pulling in a server framework too early.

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
- Introduce a thin API-oriented layer or handler helpers on top of the admissions application service.
- Add lightweight JSON management helpers such as import/export, seed, or reset utilities if they fit cleanly.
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
