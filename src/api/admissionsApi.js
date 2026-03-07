import { createSampleAdmissionsApplicationService } from '../services/admissionsApplicationService.js'

const JSON_HEADERS = Object.freeze({
  'content-type': 'application/json; charset=utf-8',
})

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

export function createAdmissionsApi({
  service = createSampleAdmissionsApplicationService(),
} = {}) {
  return {
    async handle(request = {}) {
      try {
        const method = (request.method ?? 'GET').toUpperCase()
        const url = normalizeUrl(request.url)
        const segments = url.pathname.split('/').filter(Boolean)

        if (segments[0] !== 'api' || segments[1] !== 'admissions') {
          return createJsonResponse(
            404,
            createError('not-found', `Admissions endpoint "${url.pathname}" was not found.`),
          )
        }

        if (method === 'GET' && segments[2] === 'health' && segments.length === 3) {
          return createJsonResponse(200, {
            ok: true,
            data: {
              status: 'ok',
              surface: 'admissions',
            },
          })
        }

        if (method === 'GET' && segments[2] === 'workbench' && segments.length === 3) {
          const result = await service.getWorkbenchSnapshot(readWorkbenchSelection(url.searchParams))
          return responseFromResult(result)
        }

        if (method === 'GET' && segments[2] === 'records' && segments.length === 3) {
          const result = await service.listRecords(readRecordQuery(url.searchParams))
          return responseFromResult(result)
        }

        if (method === 'GET' && segments[2] === 'records' && segments.length === 4) {
          const result = await service.getRecord(segments[3])
          return responseFromResult(result)
        }

        if (
          method === 'GET' &&
          segments[2] === 'records' &&
          segments[4] === 'summary' &&
          segments.length === 5
        ) {
          const result = await service.getRecordSummary(segments[3])
          return responseFromResult(result)
        }

        if (
          method === 'GET' &&
          segments[2] === 'records' &&
          segments[4] === 'stage-advance' &&
          segments.length === 5
        ) {
          const targetStage = url.searchParams.get('targetStage')

          if (!targetStage) {
            return createJsonResponse(
              400,
              createError('invalid-request', 'targetStage is required.', {
                field: 'targetStage',
              }),
            )
          }

          const result = await service.evaluateStageAdvance({
            id: segments[3],
            targetStage,
          })
          return responseFromResult(result)
        }

        if (method === 'GET' && segments[2] === 'queue' && segments.length === 3) {
          const result = await service.getQueueView(readQueueQuery(url.searchParams))
          return responseFromResult(result)
        }

        if (method === 'GET' && segments[2] === 'portfolio' && segments.length === 3) {
          const result = await service.getPortfolioSummary(readRecordQuery(url.searchParams))
          return responseFromResult(result)
        }

        if (
          method === 'POST' &&
          segments[2] === 'actions' &&
          segments[3] === 'stage-advance' &&
          segments.length === 4
        ) {
          const body = await parseBody(request)
          const idError = requireValue(body, 'id', 'Record id')

          if (idError) {
            return createJsonResponse(400, idError)
          }

          const targetStageError = requireValue(body, 'targetStage', 'Target stage')

          if (targetStageError) {
            return createJsonResponse(400, targetStageError)
          }

          const actorError = requireValue(body, 'actor', 'Actor')

          if (actorError) {
            return createJsonResponse(400, actorError)
          }

          const result = await service.advanceStage({
            id: body.id,
            targetStage: body.targetStage,
            actor: body.actor,
            at: body.at,
          })
          return responseFromResult(result)
        }

        return createJsonResponse(
          404,
          createError('not-found', `Admissions endpoint "${method} ${url.pathname}" was not found.`),
        )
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
