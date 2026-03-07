# Worker Brief

## Objective
- Introduce a documented frontend domain model for the admissions-to-enrollment wedge, including stable entity shapes, sample records, and state transitions that later UI and backend work can build on.

## Why It Matters
- The product thesis depends on stable contracts for person, application, document, checklist item, task, and enrollment activation. Codifying those now reduces drift before the backend exists.

## Allowed Paths
- `src/`
- `docs/`

## Forbidden Paths
- `scripts/`
- `.codex/runs/`
- `package.json`

## Required Deliverables
- Add typed-like JavaScript structures or constants for the core higher-ed entities.
- Show how those entities relate to applicant and operator workflows.
- Add concise documentation describing the model and intended use.
- Keep the implementation usable by future UI and backend tasks.

## Validation
- `npm run lint`
- `npm run build`

## Stop Conditions
- Stop if the task requires choosing a backend framework or database.
- Stop if the task expands into full API implementation.
- Stop if the repo state conflicts with the brief.

## Final Report
- Summary of changes.
- Validation results.
- Open risks or blockers.
