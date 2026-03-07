# Worker Brief

## Objective
- Prepare the repository for the next stage of implementation by adding minimal product-oriented structure, developer workflow notes, and placeholders for future admissions platform modules without breaking the current app.

## Why It Matters
- The repo needs to grow from a single prototype page into an implementation workspace with clear separation between product surfaces, platform concepts, and engineering workflow.

## Allowed Paths
- `README.md`
- `docs/`
- `src/`

## Forbidden Paths
- `scripts/codex/`
- `.codex/runs/`
- `package-lock.json`

## Required Deliverables
- Improve project structure or organization where useful without introducing a backend.
- Keep docs aligned with the current higher-ed wedge and Codex operating model.
- Avoid speculative enterprise complexity that is not yet implementable.

## Validation
- `npm run lint`
- `npm run build`

## Stop Conditions
- Stop if the task requires installing new infrastructure or services.
- Stop if the task expands into CI/CD or deployment configuration.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
