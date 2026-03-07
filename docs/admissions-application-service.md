# Admissions Application Service

This service layer is the app-facing seam for the admissions wedge. It keeps reads, queue queries, and stage actions behind one local boundary so the UI can stop importing workflow policy functions directly and future API handlers can swap persistence without changing caller behavior.

## Modules

- `src/data/admissionsRepository.js`: local in-memory repository with the minimal persistence contract the service expects.
- `src/data/jsonFileAdmissionsRepository.js`: Node-side JSON adapter for durable local state.
- `src/services/admissionsApplicationService.js`: admissions application service that wraps the domain module with query and action methods.

The repository contract is intentionally small:

- `listRecords()`
- `getRecord(id)`
- `saveRecord(record)`

Any future database adapter or API-side persistence layer only needs to satisfy those three methods.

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
- `evaluateStageAdvance({ id, targetStage })`: dry-run of the next stage action with blockers and summary context.
- `advanceStage({ id, targetStage, actor, at })`: guarded stage advancement that persists only after domain checks pass.

The service currently supports record filters by `stage`, `priority`, `term`, `studentId`, and free-text `search`.

## Why this exists

This keeps the architecture lightweight:

- UI code consumes one stable boundary.
- Workflow logic stays centralized in the domain layer.
- Persistence can change without rewriting screens.
- Thin HTTP handlers can be added later without moving business rules into controllers.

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

## Thin API handler usage

The repo now includes a thin API-style handler in `src/api/admissionsApi.js`. It parses request state, maps status codes, and delegates straight into the service contract. A future HTTP server can keep that same layering and replace only transport and repository wiring.

```js
const result = await admissionsService.advanceStage({
  id: body.id,
  targetStage: body.targetStage,
  actor: request.user.email,
  at: new Date().toISOString(),
})

if (!result.ok) {
  return Response.json(result.error, { status: result.error.code === 'not-found' ? 404 : 400 })
}

return Response.json(result.data)
```

That keeps validation, queue logic, and stage guardrails centralized while the storage mechanism evolves.
