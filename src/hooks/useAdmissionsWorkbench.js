import { useEffect, useState } from 'react'
import { createAdmissionsApi } from '../api/admissionsApi.js'

function createState() {
  return {
    loading: true,
    refreshing: false,
    data: null,
    error: null,
    action: null,
  }
}

function createApiError(response, fallbackMessage) {
  return {
    status: response?.status ?? 500,
    code: response?.body?.error?.code ?? 'unknown-error',
    message: response?.body?.error?.message ?? fallbackMessage,
    details: response?.body?.error?.details ?? null,
  }
}

async function requestWorkbenchSnapshot(api, selection) {
  const searchParams = new URLSearchParams()

  Object.entries(selection ?? {}).forEach(([key, value]) => {
    if (typeof value === 'string' && value.length > 0) {
      searchParams.set(key, value)
    }
  })

  const query = searchParams.toString()
  const response = await api.handle({
    method: 'GET',
    url: query ? `/api/admissions/workbench?${query}` : '/api/admissions/workbench',
  })

  if (!response.ok || response.body?.ok !== true) {
    throw createApiError(response, 'Unable to load the admissions workbench.')
  }

  return response.body.data
}

async function requestStageAdvance(api, payload) {
  const response = await api.handle({
    method: 'POST',
    url: '/api/admissions/actions/stage-advance',
    body: payload,
  })

  if (!response.ok || response.body?.ok !== true) {
    throw createApiError(response, 'Unable to advance the admissions record.')
  }

  return response.body.data
}

export function useAdmissionsWorkbench() {
  const [api] = useState(() => createAdmissionsApi())
  const [state, setState] = useState(createState)

  useEffect(() => {
    let cancelled = false

    async function loadInitialSnapshot() {
      setState((current) => ({
        ...current,
        loading: true,
        refreshing: false,
        error: null,
      }))

      try {
        const data = await requestWorkbenchSnapshot(api)

        if (cancelled) {
          return
        }

        setState((current) => ({
          ...current,
          loading: false,
          refreshing: false,
          data,
          error: null,
        }))
      } catch (error) {
        if (cancelled) {
          return
        }

        setState((current) => ({
          ...current,
          loading: false,
          refreshing: false,
          error,
        }))
      }
    }

    loadInitialSnapshot()

    return () => {
      cancelled = true
    }
  }, [api])

  async function reload(selection) {
    setState((current) => ({
      ...current,
      loading: current.data === null,
      refreshing: current.data !== null,
      error: null,
    }))

    try {
      const data = await requestWorkbenchSnapshot(api, selection)

      setState((current) => ({
        ...current,
        loading: false,
        refreshing: false,
        data,
        error: null,
      }))

      return { ok: true, data }
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        refreshing: false,
        error,
      }))

      return { ok: false, error }
    }
  }

  async function advanceStage({
    id,
    targetStage,
    actor = 'registrar@institution.edu',
    at = '2026-03-07T18:30:00Z',
  }) {
    setState((current) => ({
      ...current,
      action: {
        status: 'pending',
        message: 'Advancing the admissions record through the service boundary.',
      },
    }))

    try {
      const result = await requestStageAdvance(api, {
        id,
        targetStage,
        actor,
        at,
      })
      const snapshot = await requestWorkbenchSnapshot(api)

      setState((current) => ({
        ...current,
        data: snapshot,
        error: null,
        loading: false,
        refreshing: false,
        action: {
          status: 'success',
          message: `Moved ${result.record.student.firstName} ${result.record.student.lastName} to ${result.action.toStage}.`,
        },
      }))

      return { ok: true, data: result }
    } catch (error) {
      setState((current) => ({
        ...current,
        action: {
          status: 'error',
          message: error.message,
        },
      }))

      return { ok: false, error }
    }
  }

  return {
    ...state,
    advanceStage,
    reload,
  }
}
