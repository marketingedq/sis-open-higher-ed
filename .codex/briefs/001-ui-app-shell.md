# Worker Brief

## Objective
- Wire the current route-aware applicant and admissions shell to the admissions application service so the UI stops reading the domain layer directly and starts behaving like a real product surface.

## Why It Matters
- The shell now exists, but the UI still needs a cleaner data boundary, loading/error states, and simpler screen logic if it is going to scale into a real operating system instead of a clever demo.

## Allowed Paths
- `src/App.jsx`
- `src/App.css`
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
- Consume `src/services/admissionsApplicationService.js` from the UI instead of importing workflow helpers directly from `src/domain/`.
- Keep the interface clean, minimal, and production-credible on desktop and mobile.
- Add basic loading, empty, and error handling where needed so the shell feels operational rather than static.
- Preserve the current theme system and avoid adding visual complexity.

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
