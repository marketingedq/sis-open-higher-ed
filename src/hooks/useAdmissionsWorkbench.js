import { useEffect, useState } from 'react'
import { createAdmissionsApi } from '../api/admissionsApi.js'

const selectionKeys = ['applicantId', 'reviewId', 'activationId']

function normalizeSelection(selection) {
  return selectionKeys.reduce((nextSelection, key) => {
    if (typeof selection?.[key] === 'string' && selection[key].length > 0) {
      nextSelection[key] = selection[key]
    }

    return nextSelection
  }, {})
}

function mergeSelection(currentSelection, nextSelection) {
  return {
    ...normalizeSelection(currentSelection),
    ...normalizeSelection(nextSelection),
  }
}

function createState() {
  return {
    action: null,
    data: null,
    error: null,
    lastUpdatedAt: null,
    loading: true,
    refreshing: false,
    selection: {},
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
    body: payload,
    method: 'POST',
    url: '/api/admissions/actions/stage-advance',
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
        error: null,
        loading: true,
        refreshing: false,
      }))

      try {
        const data = await requestWorkbenchSnapshot(api)

        if (cancelled) {
          return
        }

        setState((current) => ({
          ...current,
          data,
          error: null,
          lastUpdatedAt: new Date().toISOString(),
          loading: false,
          refreshing: false,
          selection: normalizeSelection(data.selection),
        }))
      } catch (error) {
        if (cancelled) {
          return
        }

        setState((current) => ({
          ...current,
          error,
          loading: false,
          refreshing: false,
        }))
      }
    }

    loadInitialSnapshot()

    return () => {
      cancelled = true
    }
  }, [api])

  async function reload(nextSelection) {
    const resolvedSelection = mergeSelection(state.selection, nextSelection)

    setState((current) => ({
      ...current,
      action: null,
      error: null,
      loading: current.data === null,
      refreshing: current.data !== null,
      selection: resolvedSelection,
    }))

    try {
      const data = await requestWorkbenchSnapshot(api, resolvedSelection)

      setState((current) => ({
        ...current,
        data,
        error: null,
        lastUpdatedAt: new Date().toISOString(),
        loading: false,
        refreshing: false,
        selection: normalizeSelection(data.selection),
      }))

      return { ok: true, data }
    } catch (error) {
      setState((current) => ({
        ...current,
        error,
        loading: false,
        refreshing: false,
      }))

      return { ok: false, error }
    }
  }

  async function advanceStage({
    at = '2026-03-07T18:30:00Z',
    actor = 'registrar@institution.edu',
    id,
    targetStage,
  }) {
    const resolvedSelection = mergeSelection(state.selection, state.data?.selection)

    setState((current) => ({
      ...current,
      action: {
        message: 'Advancing the admissions record through the service boundary.',
        status: 'pending',
      },
      error: null,
    }))

    try {
      const result = await requestStageAdvance(api, {
        actor,
        at,
        id,
        targetStage,
      })
      const snapshot = await requestWorkbenchSnapshot(api, resolvedSelection)

      setState((current) => ({
        ...current,
        action: {
          message: `Moved ${result.record.student.firstName} ${result.record.student.lastName} to ${result.action.toStage}.`,
          status: 'success',
        },
        data: snapshot,
        error: null,
        lastUpdatedAt: new Date().toISOString(),
        loading: false,
        refreshing: false,
        selection: normalizeSelection(snapshot.selection),
      }))

      return { ok: true, data: result }
    } catch (error) {
      setState((current) => ({
        ...current,
        action: {
          message: error.message,
          status: 'error',
        },
      }))

      return { ok: false, error }
    }
  }

  function clearAction() {
    setState((current) => ({
      ...current,
      action: null,
    }))
  }

  return {
    ...state,
    advanceStage,
    clearAction,
    reload,
  }
}
