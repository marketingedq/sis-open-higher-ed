# Worker Brief

## Objective
- Build on the new admissions API seam with lightweight JSON management utilities and additive handler support that stays framework-agnostic.

## Why It Matters
- The service and API seams now exist. The next step is to make them more operational with JSON import/export/reset utilities and cleaner handler helpers without pulling in a server framework too early.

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
- Add lightweight JSON management helpers such as export, seed, reset, or snapshot utilities if they fit cleanly.
- Improve or extend thin API handler helpers on top of the admissions application service where that supports future UI or automation work.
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
