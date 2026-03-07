# Worker Brief

## Objective
- Extend the admissions-to-enrollment domain layer with additive mutation helpers and integrity-aware selectors for document, checklist, task, and hold interactions, ready for API-backed operator workflows.

## Why It Matters
- The domain model is now the policy core for the prototype. The next step is to make common workflow mutations explicit and safe so UI actions and API handlers do not invent record-edit logic ad hoc.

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
- Add immutable mutation helpers for common operational changes such as document receipt/verification, checklist completion, task updates, and hold clearance where they fit the current model.
- Keep auditability explicit for any mutation that changes lifecycle-relevant state.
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
