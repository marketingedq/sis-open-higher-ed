# Admissions Application Service

This service layer is the app-facing seam for the admissions wedge. It keeps reads, queue queries, and stage actions behind one local boundary so the UI can stop importing workflow policy functions directly and future API handlers can swap persistence without changing caller behavior.

## Modules

- `src/data/admissionsRepository.js`: local in-memory repository with the minimal persistence contract the service expects.
- `src/data/jsonFileAdmissionsRepository.js`: Node-side JSON adapter for durable local state.
- `src/lib/admissionsRecordSet.js`: lightweight clone and record-set assertion helpers shared by repository adapters.
- `src/services/admissionsApplicationService.js`: admissions application service that wraps the domain module with query and action methods.

The repository contract is intentionally small:

- `listRecords()`
- `getRecord(id)`
- `saveRecord(record)`

Any future database adapter or API-side persistence layer only needs to satisfy those three methods.

Repositories can also implement optional management helpers when full-dataset JSON workflows are needed:

- `exportRecords()`
- `replaceRecords(records)`
- `resetRecords()`

That optional surface is what powers local JSON import/export/reset flows without forcing the base read/write contract to grow for every adapter.

## Service methods

`createAdmissionsApplicationService({ repository })` returns async methods with a stable result shape:

```js
{
  ok: true,
  data: ...,
  meta: ...
}
```

or

```js
{
  ok: false,
  error: {
    code,
    message,
    details,
  },
}
```

Current methods:

- `listRecords(query)`: validated record reads with structural validation and workflow summary per record.
- `getRecord(id)`: full record detail, validation, readiness, and alerts for one admissions record.
- `listSummaries(query)` / `getRecordSummary(id)`: lightweight summary reads for dashboards or status cards.
- `getPortfolioSummary(query)`: aggregate counts across the filtered record set.
- `getQueueView(query)`: operator queue items with risk ranking and optional `riskLevel`, `blockedOnly`, and `limit` filtering.
- `getWorkbenchSnapshot(selection)`: UI-facing read model for the applicant portal and admissions cockpit, selected by record id or sensible defaults.
- `exportRecords(query)`: raw JSON-friendly record snapshots plus validation and portfolio metadata for automation, fixtures, or offline review.
- `importRecords({ records })`: validates a full record array and replaces the active dataset when the repository supports replacement.
- `resetRecords()`: restores the repository to its original seed snapshot when the repository supports reset.
- `evaluateStageAdvance({ id, targetStage })`: dry-run of the next stage action with blockers and summary context.
- `advanceStage({ id, targetStage, actor, at })`: guarded stage advancement that persists only after domain checks pass.

The service currently supports record filters by `stage`, `priority`, `term`, `studentId`, and free-text `search`.

## Why this exists

This keeps the architecture lightweight:

- UI code consumes one stable boundary.
- Workflow logic stays centralized in the domain layer.
- Persistence can change without rewriting screens.
- Thin HTTP handlers can be added later without moving business rules into controllers.
- JSON fixture management can stay close to the same service seam instead of leaking file logic into UI code.

## Persistence path

- `createInMemoryAdmissionsRepository()`
  - fast local UI work
  - tests
  - deterministic demos
- `createJsonFileAdmissionsRepository({ filePath })`
  - durable local storage
  - end-to-end flow validation
  - pilot-ready local deployment shape

## UI usage

Keep one service instance near app bootstrap and let components call it instead of reaching into `src/domain/` directly.

```js
import { createSampleAdmissionsRepository } from '../src/data/admissionsRepository.js'
import { createAdmissionsApplicationService } from '../src/services/admissionsApplicationService.js'

const admissionsService = createAdmissionsApplicationService({
  repository: createSampleAdmissionsRepository(),
})

const queueResult = await admissionsService.getQueueView({ stage: 'review' })

if (queueResult.ok) {
  renderQueue(queueResult.data.items)
}
```

For UI work, prefer the app-facing read models:

- use `getWorkbenchSnapshot()` for the applicant + admissions cockpit surface
- use `listRecords()`, `listSummaries()`, or `getQueueView()` for operator screens
- use `exportRecords()` only when the UI explicitly needs a raw JSON snapshot for download, inspection, or local tooling

## JSON management usage

The management methods are intentionally narrow:

- `exportRecords()` returns plain records, validation, and a portfolio summary
- `importRecords()` replaces the full dataset only after `validateApplicationSet(...)` passes
- `resetRecords()` restores the original seed snapshot used to initialize the repository

```js
const exportResult = await admissionsService.exportRecords({ stage: 'review' })

if (exportResult.ok) {
  const snapshot = exportResult.data.items
  console.log(snapshot.length)
}

const resetResult = await admissionsService.resetRecords()
```

## Thin API handler usage

The repo now includes a thin API-style transport in `src/api/admissionsApi.js`. It exposes both:

- `createAdmissionsApi({ service })`: one `handle(request)` entrypoint for local app work
- `createAdmissionsApiHandlers({ service })`: reusable per-route handlers for future HTTP adapters or automation runners

Both layers stay framework-agnostic. They accept plain request-like objects, map status codes, and delegate straight into the service contract.

```js
const handlers = createAdmissionsApiHandlers({ service: admissionsService })

const response = await handlers.importRecords({
  request: {
    method: 'POST',
    body: {
      records: incomingRecords,
    },
  },
  url: new URL('/api/admissions/management/import', 'https://sis-open.local'),
  params: {},
})
```

Current management routes are:

- `GET /api/admissions/management/export`
- `POST /api/admissions/management/import`
- `POST /api/admissions/management/reset`

That keeps validation, queue logic, stage guardrails, and JSON lifecycle operations centralized while the storage mechanism evolves.
