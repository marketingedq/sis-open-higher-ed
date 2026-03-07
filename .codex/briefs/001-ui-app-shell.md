# Worker Brief

## Objective
- Add minimal, production-credible operational editing interactions to the simplified workbench shell using the existing API/workbench seam.

## Why It Matters
- The shell is now calmer and route-aware, but it is still mostly read-only. The next step is to let staff resolve a few high-value workflow items directly from the workbench without reintroducing domain-level imports or UI sprawl.

## Allowed Paths
- `src/App.jsx`
- `src/App.css`
- `src/hooks/`
- `src/main.jsx`
- `src/components/`
- `src/routes/`
- `src/screens/`
- `index.html`

## Forbidden Paths
- `scripts/`
- `.codex/`
- `docs/`
- `src/domain/`
- `src/data/`
- `test/`

## Required Deliverables
- Keep the interface clean, minimal, and professional on desktop and mobile.
- Add a small set of real editing actions in the applicant/admissions flows only through the existing hook/API seam.
- Prefer actions like document verification, checklist completion, task follow-through, or hold clearance over broader UI expansion.
- Preserve strong loading, empty, error, and post-action feedback.
- Preserve the current theme system and avoid adding visual complexity.

## Validation
- `npm run validate`

## Stop Conditions
- Stop if the task requires changing the admissions domain contracts under `src/domain/`.
- Stop if the task requires new persistence or API contracts that do not already exist on `main`.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
