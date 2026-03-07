# Worker Brief

## Objective
- Harden the admissions-to-enrollment domain layer from the current baseline by extending validation, selectors, and test coverage without changing the UI or orchestration scripts.

## Why It Matters
- The domain model is now the policy core for the prototype. It needs to stay deterministic, easy to consume, and well-tested before more UI and service logic builds on top of it.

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
- Improve the domain module with additive selectors, evaluations, or validation rules that help real backend and operator workflows.
- Expand automated coverage for any new behavior.
- Keep documentation aligned with the actual exported API and guarantees.
- Preserve immutable behavior and explicit auditability for state transitions.

## Validation
- `npm run validate`

## Stop Conditions
- Stop if the task requires choosing a backend framework or database.
- Stop if the task expands into full API implementation.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
