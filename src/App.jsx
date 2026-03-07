import { useEffect, useState } from 'react'
import './App.css'
import ContextCard from './components/ContextCard.jsx'
import FeedbackBanner from './components/FeedbackBanner.jsx'
import StatusPill from './components/StatusPill.jsx'
import SurfaceShell from './components/SurfaceShell.jsx'
import ThemeControls from './components/ThemeControls.jsx'
import WorkbenchSelectCard from './components/WorkbenchSelectCard.jsx'
import WorkbenchStatusCard from './components/WorkbenchStatusCard.jsx'
import { useAdmissionsWorkbench } from './hooks/useAdmissionsWorkbench.js'
import { admissionsRoutes, applicantRoutes, navigateTo, useCurrentRoute } from './routes/router.js'
import { formatStatusLabel } from './screens/screenFormatting.js'
import { screenRegistry } from './screens/screenRegistry.js'
import {
  applyTheme,
  buildTheme,
  defaultThemeChoice,
  getPresetChoice,
  getThemeLabel,
  loadStoredTheme,
  saveTheme,
  themeFields,
  themePresets,
} from './themeSystem.js'
import { modeOptions } from './siteContent.js'

const surfaceContent = {
  applicant: {
    eyebrow: 'Applicant workspace',
    supportingCopy: 'Status, documents, and the next step in one calm view.',
    title: modeOptions[0].label,
    trustPills: ['Status', 'Checklist', 'Messages', 'Activation'],
  },
  admissions: {
    eyebrow: 'Staff workspace',
    supportingCopy: 'Queue, case review, and final handoff from one workbench.',
    title: modeOptions[1].label,
    trustPills: ['Queue', 'Review', 'Audit', 'Handoff'],
  },
}

function buildEvaluationOptions(evaluations) {
  return evaluations.map((item) => ({
    label: `${item.summary.student} · ${formatStatusLabel(item.summary.stage)}`,
    note: item.summary.nextAction,
    value: item.id,
  }))
}

function buildActivationOptions(evaluations) {
  return [...evaluations]
    .sort((left, right) => Number(right.activationReady) - Number(left.activationReady))
    .map((item) => ({
      label: `${item.summary.student} · ${item.activationReady ? 'Ready now' : formatStatusLabel(item.summary.stage)}`,
      note: item.summary.nextAction,
      value: item.id,
    }))
}

function getBannerProps({ action, clearAction, error, onRefresh, refreshing }) {
  if (action?.status === 'pending') {
    return {
      detail: action.message,
      title: 'Updating record',
      tone: 'pending',
    }
  }

  if (action?.status === 'success') {
    return {
      detail: action.message,
      onDismiss: clearAction,
      title: 'Record updated',
      tone: 'success',
    }
  }

  if (action?.status === 'error') {
    return {
      detail: action.message,
      onDismiss: clearAction,
      title: 'Action failed',
      tone: 'error',
    }
  }

  if (error) {
    return {
      actionLabel: 'Retry',
      detail: error.message,
      onAction: onRefresh,
      title: 'Refresh failed',
      tone: 'error',
    }
  }

  if (refreshing) {
    return {
      detail: 'Pulling the latest workbench snapshot through the local API seam.',
      title: 'Refreshing workbench',
      tone: 'pending',
    }
  }

  return null
}

function StatusShell({
  actionLabel,
  currentPath,
  currentSurface,
  description,
  onAction,
  railSections,
  routes,
  surfaceConfig,
  surfaceOptions,
  title,
  tone,
}) {
  return (
    <SurfaceShell
      currentPath={currentPath}
      currentSurface={currentSurface}
      eyebrow={surfaceConfig.eyebrow}
      railSections={railSections}
      routes={routes}
      sidebarSections={[
        <ContextCard
          key="route-context"
          copy={routes.find((route) => route.path === currentPath)?.description ?? surfaceConfig.supportingCopy}
          eyebrow="Route"
          rows={[
            { label: 'Surface', value: surfaceConfig.title },
            { label: 'Screen', value: routes.find((route) => route.path === currentPath)?.label ?? 'Overview' },
          ]}
          title={routes.find((route) => route.path === currentPath)?.label ?? surfaceConfig.title}
        />,
      ]}
      surfaceOptions={surfaceOptions}
      supportingCopy={surfaceConfig.supportingCopy}
      title={surfaceConfig.title}
      trustPills={surfaceConfig.trustPills}
    >
      <section className="screen-stack">
        <article className="shell-card shell-status-view">
          <StatusPill tone={tone}>{title}</StatusPill>
          <p className="card-copy">{description}</p>
          {actionLabel && onAction ? (
            <div className="action-row">
              <button className="primary-button" type="button" onClick={onAction}>
                {actionLabel}
              </button>
            </div>
          ) : null}
        </article>
      </section>
    </SurfaceShell>
  )
}

function App() {
  const route = useCurrentRoute()
  const [themeChoice, setThemeChoice] = useState(loadStoredTheme)
  const {
    action,
    advanceStage,
    clearAction,
    data,
    error,
    lastUpdatedAt,
    loading,
    refreshing,
    reload,
  } = useAdmissionsWorkbench()

  const runtimeTheme = buildTheme(themeChoice.colors)
  const surfaceConfig = surfaceContent[route.surface]
  const surfaceRoutes = route.surface === 'applicant' ? applicantRoutes : admissionsRoutes
  const ActiveScreen = screenRegistry[route.surface][route.id]

  const surfaceOptions = [
    {
      audience: modeOptions[0].audience,
      id: 'applicant',
      label: modeOptions[0].label,
      path: applicantRoutes[0].path,
    },
    {
      audience: modeOptions[1].audience,
      id: 'admissions',
      label: modeOptions[1].label,
      path: admissionsRoutes[0].path,
    },
  ]

  useEffect(() => {
    applyTheme(runtimeTheme)
    saveTheme(themeChoice)
  }, [runtimeTheme, themeChoice])

  useEffect(() => {
    if (route.redirectTo && window.location.pathname !== route.redirectTo) {
      navigateTo(route.redirectTo, { replace: true })
    }
  }, [route.redirectTo])

  useEffect(() => {
    document.title = `SIS/OPEN | ${surfaceConfig.title} | ${route.label}`
  }, [route.label, surfaceConfig.title])

  const resetTheme = () => {
    setThemeChoice({
      colors: { ...defaultThemeChoice.colors },
      presetId: defaultThemeChoice.presetId,
    })
  }

  const choosePreset = (presetId) => {
    setThemeChoice(getPresetChoice(presetId))
  }

  const updateTheme = (field, value) => {
    setThemeChoice((currentChoice) => ({
      colors: {
        ...currentChoice.colors,
        [field]: value,
      },
      presetId: 'custom',
    }))
  }

  const sharedRailSections = [
    <WorkbenchStatusCard
      key="workbench-status"
      error={error}
      lastUpdatedAt={lastUpdatedAt}
      loading={loading}
      onRefresh={() => reload()}
      refreshing={refreshing}
    />,
    <ThemeControls
      key="theme-controls"
      onChoosePreset={choosePreset}
      onReset={resetTheme}
      onUpdateTheme={updateTheme}
      themeChoice={themeChoice}
      themeFields={themeFields}
      themeLabel={getThemeLabel(themeChoice)}
      themePresets={themePresets}
    />,
  ]

  if (error && !data) {
    return (
      <StatusShell
        actionLabel="Retry load"
        currentPath={route.path}
        currentSurface={route.surface}
        description={error.message}
        onAction={() => reload()}
        railSections={sharedRailSections}
        routes={surfaceRoutes}
        surfaceConfig={surfaceConfig}
        surfaceOptions={surfaceOptions}
        title={`Load failed (${error.status ?? 'error'})`}
        tone="blocked"
      />
    )
  }

  if (loading || !data?.applicant || !data?.admissions) {
    return (
      <StatusShell
        currentPath={route.path}
        currentSurface={route.surface}
        description={
          refreshing
            ? 'Refreshing the admissions workbench through the local API seam.'
            : 'Loading the admissions workbench through the local API seam.'
        }
        railSections={sharedRailSections}
        routes={surfaceRoutes}
        surfaceConfig={surfaceConfig}
        surfaceOptions={surfaceOptions}
        title={refreshing ? 'Refreshing workbench' : 'Loading workbench'}
        tone="warn"
      />
    )
  }

  const applicant = data.applicant
  const admissions = {
    ...data.admissions,
    action,
    onAdvanceActivation: () =>
      advanceStage({
        id: data.admissions.activationRecord?.id,
        targetStage: 'activated',
      }),
  }
  const selection = data.selection ?? {}
  const evaluations = data.admissions.flowPortfolio.evaluations ?? []
  const applicantOptions = buildEvaluationOptions(evaluations)
  const reviewOptions = buildEvaluationOptions(evaluations)
  const activationOptions = buildActivationOptions(evaluations)
  const bannerProps = getBannerProps({
    action,
    clearAction,
    error: error && data ? error : null,
    onRefresh: () => reload(),
    refreshing,
  })

  const handleApplicantSelect = (applicantId) => {
    reload({ applicantId })
  }

  const handleOpenCasework = (reviewId) => {
    navigateTo(admissionsRoutes[1].path)
    reload({ reviewId })
  }

  const handleReviewSelect = (reviewId) => {
    reload({ reviewId })
  }

  const handleOpenActivation = (activationId) => {
    navigateTo(admissionsRoutes[2].path)
    reload({ activationId })
  }

  const handleActivationSelect = (activationId) => {
    reload({ activationId })
  }

  let sidebarSections = []

  if (route.surface === 'applicant') {
    sidebarSections = [
      <WorkbenchSelectCard
        key="applicant-select"
        description="Switch the active applicant without leaving the current route."
        disabled={refreshing}
        label="Record"
        onChange={handleApplicantSelect}
        options={applicantOptions}
        title="View applicant"
        value={selection.applicantId ?? applicant.record.id}
      />,
      <ContextCard
        key="applicant-context"
        copy={applicant.summary.nextAction}
        eyebrow="Focus"
        rows={[
          { label: 'Program', value: applicant.record.program },
          { label: 'Term', value: applicant.record.term },
          {
            label: 'Next stage',
            value: applicant.summary.nextStage
              ? formatStatusLabel(applicant.summary.nextStage)
              : 'Complete',
          },
        ]}
        title={applicant.summary.student}
      />,
    ]
  } else if (route.id === 'queue') {
    sidebarSections = [
      <WorkbenchSelectCard
        key="queue-jump"
        description="Jump straight from the shared queue into casework."
        disabled={refreshing}
        label="Queue jump"
        onChange={handleOpenCasework}
        options={reviewOptions}
        title="Open case"
        value={selection.reviewId ?? admissions.reviewRecord?.id ?? reviewOptions[0]?.value ?? ''}
      />,
      <ContextCard
        key="queue-context"
        copy={admissions.topQueueItem?.nextAction ?? 'No cases are waiting in the current queue.'}
        eyebrow="Queue"
        rows={[
          {
            label: 'Ready now',
            value: String(admissions.readyToActivate.length),
          },
          {
            label: 'Needs review',
            value: String(admissions.humanReviewCases.length),
          },
          {
            label: 'Blocked',
            value: String(admissions.flowPortfolio.blockedRecords),
          },
        ]}
        title={admissions.topQueueItem?.student ?? 'Queue is clear'}
      />,
    ]
  } else if (route.id === 'casework') {
    sidebarSections = [
      <WorkbenchSelectCard
        key="casework-select"
        description="Switch the active review record without leaving casework."
        disabled={refreshing}
        label="Case"
        onChange={handleReviewSelect}
        options={reviewOptions}
        title="Review record"
        value={selection.reviewId ?? admissions.reviewRecord?.id ?? ''}
      />,
      <ContextCard
        key="casework-context"
        copy={admissions.reviewSummary.nextAction}
        eyebrow="Case"
        rows={[
          { label: 'Stage', value: formatStatusLabel(admissions.reviewRecord.stage) },
          {
            label: 'Blockers',
            value: String(admissions.reviewSummary.blockers.length),
          },
          { label: 'Alerts', value: String(admissions.reviewAlerts.length) },
        ]}
        title={admissions.reviewSummary.student}
      />,
    ]
  } else {
    sidebarSections = [
      <WorkbenchSelectCard
        key="activation-select"
        description="Preview or run the handoff for a different record."
        disabled={refreshing}
        label="Activation"
        onChange={handleActivationSelect}
        options={activationOptions}
        title="Activation record"
        value={selection.activationId ?? admissions.activationRecord?.id ?? ''}
      />,
      <ContextCard
        key="activation-context"
        copy={admissions.activationSummary.nextAction}
        eyebrow="Handoff"
        rows={[
          { label: 'Stage', value: formatStatusLabel(admissions.activationRecord.stage) },
          {
            label: 'Ready now',
            value: admissions.activationPreview.advanced ? 'Yes' : 'No',
          },
          {
            label: 'Open alerts',
            value: String(admissions.activationAlerts.length),
          },
        ]}
        title={admissions.activationSummary.student}
      />,
    ]
  }

  return (
    <SurfaceShell
      currentPath={route.path}
      currentSurface={route.surface}
      eyebrow={surfaceConfig.eyebrow}
      railSections={sharedRailSections}
      routes={surfaceRoutes}
      sidebarSections={sidebarSections}
      surfaceOptions={surfaceOptions}
      supportingCopy={surfaceConfig.supportingCopy}
      title={surfaceConfig.title}
      trustPills={surfaceConfig.trustPills}
    >
      {bannerProps ? <FeedbackBanner {...bannerProps} /> : null}
      <ActiveScreen
        admissions={admissions}
        applicant={applicant}
        onOpenActivation={handleOpenActivation}
        onOpenCasework={handleOpenCasework}
      />
    </SurfaceShell>
  )
}

export default App
