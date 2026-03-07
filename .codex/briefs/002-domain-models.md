# Worker Brief

## Objective
- Extend the admissions-to-enrollment domain layer into the next lifecycle gap: decision approval, commitment, and offer-to-deposit state changes that still fit the current lightweight record aggregate.

## Why It Matters
- The domain model now supports core operational edits. The next step is to close the biggest lifecycle gap inside the higher-ed wedge: offer, decision, and commitment state that sits between admit review and deposit/activation.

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
- Add immutable helpers, selectors, or integrity checks for decision approval, commitment, or closely related lifecycle state where they fit the current record model.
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
