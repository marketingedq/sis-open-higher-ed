# Worker Brief

## Objective
- Evolve the current validated workspace into a route-aware product shell with reusable layouts for the applicant and admissions surfaces, while keeping the UI minimal, task-first, and themeable.

## Why It Matters
- The repo now has a real admissions domain layer. The next frontend step is to stop treating the entire product as one page and move toward actual product screens without losing the clean, low-friction UX.

## Allowed Paths
- `src/App.jsx`
- `src/App.css`
- `src/main.jsx`
- `src/components/`
- `src/routes/`
- `index.html`

## Forbidden Paths
- `scripts/`
- `.codex/`
- `docs/`
- `src/domain/`
- `src/services/`
- `test/`

## Required Deliverables
- Introduce route-level or location-backed screen separation for the applicant and admissions surfaces.
- Preserve the current theme system and keep institution-selectable color controls usable.
- Keep the interface clean, minimal, and production-credible on desktop and mobile.
- Reuse the current admissions domain outputs instead of inventing disconnected mock copy where possible.

## Validation
- `npm run validate`

## Stop Conditions
- Stop if the task requires backend, API, or persistence decisions.
- Stop if the task requires changing the admissions domain contracts under `src/domain/`.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
