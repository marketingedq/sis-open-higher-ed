# Worker Brief

## Objective
- Extend the admissions-to-enrollment domain layer with additive mutation helpers and integrity-aware selectors for document, checklist, task, and hold interactions without changing the UI or service boundaries.

## Why It Matters
- The domain model is now the policy core for the prototype. The next step is to make common workflow mutations explicit and safe so UI actions and API handlers do not have to invent record-edit logic ad hoc.

## Allowed Paths
- `src/domain/`
- `test/`
- `docs/backend-domain-validation.md`

## Forbidden Paths
- `src/App.jsx`
- `src/App.css`
- `src/services/`
- `scripts/`
- `.codex/runs/`
- `package.json`

## Required Deliverables
- Improve the domain module with additive selectors, evaluations, or mutation helpers that help real backend and operator workflows.
- Expand automated coverage for any new behavior.
- Keep documentation aligned with the actual exported API and guarantees.
- Preserve immutable behavior and explicit auditability for state transitions.

## Validation
- `npm run validate`

## Stop Conditions
- Stop if the task requires choosing a backend framework or database.
- Stop if the task expands into UI implementation or full API implementation.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
