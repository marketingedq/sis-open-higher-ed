import { createSampleAdmissionsApplicationService } from '../services/admissionsApplicationService.js'

const JSON_HEADERS = Object.freeze({
  'content-type': 'application/json; charset=utf-8',
})

const ADMISSIONS_API_ROUTES = Object.freeze([
  { method: 'GET', pattern: ['health'], handler: 'health' },
  { method: 'GET', pattern: ['workbench'], handler: 'getWorkbench' },
  { method: 'GET', pattern: ['records'], handler: 'listRecords' },
  { method: 'GET', pattern: ['records', ':id'], handler: 'getRecord' },
  { method: 'GET', pattern: ['records', ':id', 'summary'], handler: 'getRecordSummary' },
  { method: 'GET', pattern: ['records', ':id', 'stage-advance'], handler: 'evaluateStageAdvance' },
  { method: 'GET', pattern: ['queue'], handler: 'getQueue' },
  { method: 'GET', pattern: ['portfolio'], handler: 'getPortfolio' },
  { method: 'GET', pattern: ['management', 'export'], handler: 'exportRecords' },
  { method: 'POST', pattern: ['management', 'import'], handler: 'importRecords' },
  { method: 'POST', pattern: ['management', 'reset'], handler: 'resetRecords' },
  { method: 'POST', pattern: ['actions', 'stage-advance'], handler: 'advanceStage' },
])

function createJsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: JSON_HEADERS,
    body,
  }
}

function getStatusForErrorCode(code) {
  switch (code) {
    case 'invalid-id':
    case 'invalid-json':
    case 'invalid-request':
      return 400
    case 'not-found':
      return 404
    case 'stage-advance-blocked':
      return 409
    case 'unsupported-operation':
      return 501
    case 'repository-error':
      return 500
    default:
      return 422
  }
}

function createError(code, message, details) {
  return {
    ok: false,
    error: {
      code,
      message,
      details,
    },
  }
}

function responseFromResult(result, successStatus = 200) {
  if (result?.ok === true) {
    return createJsonResponse(successStatus, result)
  }

  return createJsonResponse(getStatusForErrorCode(result?.error?.code), result)
}

function normalizeUrl(url) {
  return new URL(typeof url === 'string' ? url : '/api/admissions/health', 'https://sis-open.local')
}

function createRequestContext(request = {}) {
  const method = (request.method ?? 'GET').toUpperCase()
  const url = normalizeUrl(request.url)

  return {
    method,
    request,
    segments: url.pathname.split('/').filter(Boolean),
    url,
  }
}

function getAdmissionsPathSegments(segments) {
  if (segments[0] !== 'api' || segments[1] !== 'admissions') {
    return null
  }

  return segments.slice(2)
}

function matchRoutePattern(pathSegments, pattern) {
  if (pathSegments.length !== pattern.length) {
    return null
  }

  const params = {}

  for (let index = 0; index < pattern.length; index += 1) {
    const expectedSegment = pattern[index]
    const actualSegment = pathSegments[index]

    if (expectedSegment.startsWith(':')) {
      params[expectedSegment.slice(1)] = actualSegment
      continue
    }

    if (expectedSegment !== actualSegment) {
      return null
    }
  }

  return params
}

function resolveAdmissionsRoute(method, pathSegments) {
  for (const route of ADMISSIONS_API_ROUTES) {
    if (route.method !== method) {
      continue
    }

    const params = matchRoutePattern(pathSegments, route.pattern)

    if (params) {
      return {
        handlerName: route.handler,
        params,
      }
    }
  }

  return null
}

function createServiceHandler(run, { successStatus = 200 } = {}) {
  return async (context) => {
    const result = await run(context)
    return responseFromResult(result, successStatus)
  }
}

function readSearchParam(searchParams, key) {
  const values = searchParams.getAll(key).filter((value) => value.length > 0)

  if (values.length === 0) {
    return undefined
  }

  return values.length === 1 ? values[0] : values
}

function readIntegerParam(searchParams, key) {
  const value = searchParams.get(key)

  if (value === null || value === '') {
    return undefined
  }

  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) ? parsed : undefined
}

function readBooleanParam(searchParams, key) {
  const value = searchParams.get(key)

  if (value === null || value === '') {
    return undefined
  }

  if (value === 'true') {
    return true
  }

  if (value === 'false') {
    return false
  }

  return undefined
}

function readRecordQuery(searchParams) {
  return {
    search: searchParams.get('search') ?? undefined,
    stage: readSearchParam(searchParams, 'stage'),
    priority: readSearchParam(searchParams, 'priority'),
    term: readSearchParam(searchParams, 'term'),
    studentId: readSearchParam(searchParams, 'studentId'),
    limit: readIntegerParam(searchParams, 'limit'),
  }
}

function readQueueQuery(searchParams) {
  return {
    ...readRecordQuery(searchParams),
    blockedOnly: readBooleanParam(searchParams, 'blockedOnly'),
    riskLevel: readSearchParam(searchParams, 'riskLevel'),
  }
}

function readWorkbenchSelection(searchParams) {
  return {
    applicantId: searchParams.get('applicantId') ?? undefined,
    reviewId: searchParams.get('reviewId') ?? undefined,
    activationId: searchParams.get('activationId') ?? undefined,
  }
}

async function parseBody(request) {
  if (typeof request?.json === 'function') {
    return request.json()
  }

  if (request?.body === undefined || request.body === null || request.body === '') {
    return {}
  }

  if (typeof request.body === 'string') {
    try {
      return JSON.parse(request.body)
    } catch {
      throw createError('invalid-json', 'Request body must contain valid JSON.')
    }
  }

  if (typeof request.body === 'object') {
    return request.body
  }

  throw createError('invalid-json', 'Request body must contain valid JSON.')
}

function requireValue(body, key, label) {
  if (typeof body?.[key] !== 'string' || body[key].trim().length === 0) {
    return createError('invalid-request', `${label} is required.`, { field: key })
  }

  return null
}

export function createAdmissionsApiHandlers({
  service = createSampleAdmissionsApplicationService(),
} = {}) {
  return {
    health() {
      return createJsonResponse(200, {
        ok: true,
        data: {
          status: 'ok',
          surface: 'admissions',
        },
      })
    },

    getWorkbench: createServiceHandler(({ url }) =>
      service.getWorkbenchSnapshot(readWorkbenchSelection(url.searchParams)),
    ),

    listRecords: createServiceHandler(({ url }) => service.listRecords(readRecordQuery(url.searchParams))),

    getRecord: createServiceHandler(({ params }) => service.getRecord(params.id)),

    getRecordSummary: createServiceHandler(({ params }) => service.getRecordSummary(params.id)),

    evaluateStageAdvance: createServiceHandler(({ params, url }) => {
      const targetStage = url.searchParams.get('targetStage')

      if (!targetStage) {
        return createError('invalid-request', 'targetStage is required.', {
          field: 'targetStage',
        })
      }

      return service.evaluateStageAdvance({
        id: params.id,
        targetStage,
      })
    }),

    getQueue: createServiceHandler(({ url }) => service.getQueueView(readQueueQuery(url.searchParams))),

    getPortfolio: createServiceHandler(({ url }) =>
      service.getPortfolioSummary(readRecordQuery(url.searchParams)),
    ),

    exportRecords: createServiceHandler(({ url }) => service.exportRecords(readRecordQuery(url.searchParams))),

    importRecords: createServiceHandler(async ({ request }) => {
      const body = await parseBody(request)
      return service.importRecords(body)
    }),

    resetRecords: createServiceHandler(() => service.resetRecords()),

    advanceStage: createServiceHandler(async ({ request }) => {
      const body = await parseBody(request)
      const idError = requireValue(body, 'id', 'Record id')

      if (idError) {
        return idError
      }

      const targetStageError = requireValue(body, 'targetStage', 'Target stage')

      if (targetStageError) {
        return targetStageError
      }

      const actorError = requireValue(body, 'actor', 'Actor')

      if (actorError) {
        return actorError
      }

      return service.advanceStage({
        id: body.id,
        targetStage: body.targetStage,
        actor: body.actor,
        at: body.at,
      })
    }),
  }
}

export function createAdmissionsApi({
  service = createSampleAdmissionsApplicationService(),
} = {}) {
  const handlers = createAdmissionsApiHandlers({ service })

  return {
    handlers,

    async handle(request = {}) {
      try {
        const context = createRequestContext(request)
        const pathSegments = getAdmissionsPathSegments(context.segments)

        if (!pathSegments) {
          return createJsonResponse(
            404,
            createError('not-found', `Admissions endpoint "${context.url.pathname}" was not found.`),
          )
        }

        const matchedRoute = resolveAdmissionsRoute(context.method, pathSegments)

        if (!matchedRoute) {
          return createJsonResponse(
            404,
            createError(
              'not-found',
              `Admissions endpoint "${context.method} ${context.url.pathname}" was not found.`,
            ),
          )
        }

        return await handlers[matchedRoute.handlerName]({
          ...context,
          params: matchedRoute.params,
        })
      } catch (error) {
        if (error?.ok === false) {
          return createJsonResponse(getStatusForErrorCode(error.error.code), error)
        }

        return createJsonResponse(
          500,
          createError('repository-error', 'Admissions API request failed unexpectedly.', {
            message: error instanceof Error ? error.message : String(error),
          }),
        )
      }
    },
  }
}
