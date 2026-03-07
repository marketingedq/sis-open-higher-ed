import { useSyncExternalStore } from 'react'

export const applicantRoutes = Object.freeze([
  {
    id: 'overview',
    label: 'Overview',
    description: 'Status, next action, and due items for the student-facing flow.',
    path: '/applicant',
    surface: 'applicant',
  },
  {
    id: 'checklist',
    label: 'Checklist',
    description: 'Documents, checklist requirements, and blockers still in the way.',
    path: '/applicant/checklist',
    surface: 'applicant',
  },
  {
    id: 'journey',
    label: 'Journey',
    description: 'Lifecycle progress and the audit trail from admit to enrollment.',
    path: '/applicant/journey',
    surface: 'applicant',
  },
])

export const admissionsRoutes = Object.freeze([
  {
    id: 'queue',
    label: 'Queue',
    description: 'Portfolio health and the cases staff should work first.',
    path: '/admissions',
    surface: 'admissions',
  },
  {
    id: 'casework',
    label: 'Casework',
    description: 'Validated record review, alerts, and operational follow-through.',
    path: '/admissions/casework',
    surface: 'admissions',
  },
  {
    id: 'activation',
    label: 'Activation',
    description: 'Downstream readiness and the final admissions-to-enrollment handoff.',
    path: '/admissions/activation',
    surface: 'admissions',
  },
])

const locationEvent = 'sis-open:navigate'
const defaultRoute = applicantRoutes[0]
const routeIndex = new Map(
  [...applicantRoutes, ...admissionsRoutes].map((route) => [route.path, route]),
)

function normalizePath(pathname) {
  if (!pathname || pathname === '/') {
    return '/'
  }

  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
}

function getFallbackRoute(pathname) {
  return pathname.startsWith('/admissions') ? admissionsRoutes[0] : applicantRoutes[0]
}

function readPathname() {
  if (typeof window === 'undefined') {
    return defaultRoute.path
  }

  return normalizePath(window.location.pathname)
}

export function resolveRoute(pathname) {
  const normalizedPath = normalizePath(pathname)
  const exactMatch = routeIndex.get(normalizedPath)

  if (exactMatch) {
    return {
      ...exactMatch,
      redirectTo: null,
      requestedPath: normalizedPath,
    }
  }

  if (normalizedPath === '/') {
    return {
      ...defaultRoute,
      redirectTo: defaultRoute.path,
      requestedPath: normalizedPath,
    }
  }

  const fallbackRoute = getFallbackRoute(normalizedPath)

  return {
    ...fallbackRoute,
    redirectTo: fallbackRoute.path,
    requestedPath: normalizedPath,
  }
}

function subscribe(callback) {
  if (typeof window === 'undefined') {
    return () => {}
  }

  window.addEventListener('popstate', callback)
  window.addEventListener(locationEvent, callback)

  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener(locationEvent, callback)
  }
}

export function useCurrentRoute() {
  const pathname = useSyncExternalStore(subscribe, readPathname, () => defaultRoute.path)

  return resolveRoute(pathname)
}

export function navigateTo(pathname, { replace = false } = {}) {
  if (typeof window === 'undefined') {
    return
  }

  const nextPath = normalizePath(pathname)
  const currentPath = normalizePath(window.location.pathname)

  if (nextPath === currentPath) {
    return
  }

  const historyMethod = replace ? 'replaceState' : 'pushState'
  window.history[historyMethod]({}, '', nextPath)
  window.dispatchEvent(new Event(locationEvent))
}
