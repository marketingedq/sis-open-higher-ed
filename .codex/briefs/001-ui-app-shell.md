# Worker Brief

## Objective
- Simplify and harden the current route-aware applicant and admissions shell now that it already consumes the local API/workbench seam.

## Why It Matters
- The UI is now backed by a real application/API seam. The next step is to reduce visual noise, tighten task flows, and add small but real operator interactions without falling back to domain-level imports.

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
- Keep the interface cleaner, more minimal, and more professional on desktop and mobile.
- Simplify copy, reduce dashboard-style clutter, and make the main actions easier to understand.
- Add or refine UI interactions only through the existing workbench/API seam; do not reintroduce direct domain imports.
- Improve loading, empty, error, and post-action feedback where the current shell still feels static.
- Preserve the current theme system and avoid adding visual complexity.

## Validation
- `npm run validate`

## Stop Conditions
- Stop if the task requires changing the admissions domain contracts under `src/domain/`.
- Stop if the task requires persistence or API changes outside the existing UI seam.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
