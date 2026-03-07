import { useEffect, useState } from 'react'
import './App.css'
import StatusPill from './components/StatusPill.jsx'
import SurfaceShell from './components/SurfaceShell.jsx'
import ThemeControls from './components/ThemeControls.jsx'
import { applicationStages } from './domain/admissionsFlow.js'
import { useAdmissionsWorkbench } from './hooks/useAdmissionsWorkbench.js'
import { experiences, guardrails, modeOptions } from './siteContent.js'
import { admissionsRoutes, applicantRoutes, navigateTo, useCurrentRoute } from './routes/router.js'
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

const stageLabels = {
  inquiry: 'Inquiry',
  applicant: 'Applicant',
  review: 'Review',
  admitted: 'Admitted',
  'deposit-paid': 'Deposit paid',
  activated: 'Activated',
}

const labelOverrides = {
  transcript: 'Transcript',
  'residency-proof': 'Residency proof',
  'immunization-record': 'Immunization record',
  essay: 'Essay',
  'application-complete': 'Application complete',
  'decision-approved': 'Decision approved',
  'orientation-booked': 'Orientation booked',
  'credential-activation': 'Credential activation',
  'deposit-cleared': 'Deposit cleared',
  'billing-plan': 'Billing plan',
  'residency-exception': 'Residency exception',
  crmSync: 'CRM sync',
  sisSync: 'SIS sync',
  identityProvisioning: 'Identity provisioning',
  billing: 'Billing',
}

const screenRegistry = {
  applicant: {
    overview: ApplicantOverviewScreen,
    checklist: ApplicantChecklistScreen,
    journey: ApplicantJourneyScreen,
  },
  admissions: {
    queue: AdmissionsQueueScreen,
    casework: AdmissionsCaseworkScreen,
    activation: AdmissionsActivationScreen,
  },
}

function App() {
  const route = useCurrentRoute()
  const [themeChoice, setThemeChoice] = useState(loadStoredTheme)
  const { action, advanceStage, data, error, loading, refreshing, reload } = useAdmissionsWorkbench()

  const runtimeTheme = buildTheme(themeChoice.colors)
  const surfaceExperience =
    route.surface === 'applicant' ? experiences.applicant : experiences.operations
  const surfaceLabel =
    route.surface === 'applicant' ? modeOptions[0].label : 'Admissions Cockpit'
  const surfaceRoutes = route.surface === 'applicant' ? applicantRoutes : admissionsRoutes
  const ActiveScreen = screenRegistry[route.surface][route.id]

  const surfaceOptions = [
    {
      id: 'applicant',
      label: modeOptions[0].label,
      audience: modeOptions[0].audience,
      path: applicantRoutes[0].path,
    },
    {
      id: 'admissions',
      label: 'Admissions Cockpit',
      audience: modeOptions[1].audience,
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
    document.title = `SIS/OPEN | ${surfaceLabel} | ${route.label}`
  }, [route.label, surfaceLabel])

  const resetTheme = () => {
    setThemeChoice({
      presetId: defaultThemeChoice.presetId,
      colors: { ...defaultThemeChoice.colors },
    })
  }

  const choosePreset = (presetId) => {
    setThemeChoice(getPresetChoice(presetId))
  }

  const updateTheme = (field, value) => {
    setThemeChoice((currentChoice) => ({
      presetId: 'custom',
      colors: {
        ...currentChoice.colors,
        [field]: value,
      },
    }))
  }

  const sharedRailSections = [
    <ThemeControls
      key="theme"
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
      <SurfaceShell
        currentPath={route.path}
        currentSurface={route.surface}
        eyebrow={
          route.surface === 'applicant' ? 'Student-facing surface' : 'Staff-facing surface'
        }
        railSections={[
          ...sharedRailSections,
          <section className="shell-card" key="error-rail">
            <p className="eyebrow">Recovery</p>
            <h2>Reload snapshot</h2>
            <p className="section-copy">
              Keep the UI deterministic. Retry the full snapshot instead of working from partial state.
            </p>
            <button className="ghost-button" onClick={() => reload()}>
              Retry load
            </button>
          </section>,
        ]}
        routes={surfaceRoutes}
        sidebarSections={[
          <section className="shell-card" key="error-sidebar">
            <p className="eyebrow">Workbench status</p>
            <h2>Unavailable</h2>
            <p className="section-copy">{error.message}</p>
          </section>,
        ]}
        surfaceOptions={surfaceOptions}
        supportingCopy={surfaceExperience.modeIntro}
        title={surfaceLabel}
        trustPills={surfaceExperience.trustPills}
      >
        <section className="screen-stack">
          <article className="shell-card">
            <EmptyState
              copy={error.message}
              title={`Load failed (${error.status ?? 'error'})`}
            />
          </article>
        </section>
      </SurfaceShell>
    )
  }

  if (loading || !data?.applicant || !data?.admissions) {
    const loadingCopy = refreshing
      ? 'Refreshing the admissions workbench from the local API contract.'
      : 'Loading the admissions workbench from the local API contract.'

    return (
      <SurfaceShell
        currentPath={route.path}
        currentSurface={route.surface}
        eyebrow={
          route.surface === 'applicant' ? 'Student-facing surface' : 'Staff-facing surface'
        }
        railSections={[
          ...sharedRailSections,
          <section className="shell-card" key="loading-rail">
            <p className="eyebrow">Architecture</p>
            <h2>Thin local API</h2>
            <p className="section-copy">
              The UI now waits on the same contract the future HTTP layer will expose.
            </p>
          </section>,
        ]}
        routes={surfaceRoutes}
        sidebarSections={[
          <section className="shell-card" key="loading-sidebar">
            <p className="eyebrow">Workbench status</p>
            <h2>Loading</h2>
            <p className="section-copy">{loadingCopy}</p>
          </section>,
        ]}
        surfaceOptions={surfaceOptions}
        supportingCopy={surfaceExperience.modeIntro}
        title={surfaceLabel}
        trustPills={surfaceExperience.trustPills}
      >
        <section className="screen-stack">
          <article className="shell-card">
            <EmptyState
              copy={loadingCopy}
              title={refreshing ? 'Refreshing workbench' : 'Loading workbench'}
            />
          </article>
        </section>
      </SurfaceShell>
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

  const sidebarSections =
    route.surface === 'applicant'
      ? [
          <section className="shell-card" key="applicant-focus">
            <p className="eyebrow">Portal focus</p>
            <h2>{applicant.summary.student}</h2>
            <p className="section-copy">{applicant.summary.nextAction}</p>
            <InfoList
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
            />
          </section>,
          <section className="shell-card" key="applicant-rules">
            <p className="eyebrow">Operating rules</p>
            <div className="status-list">
              {guardrails.slice(0, 2).map((item) => (
                <StatusRow
                  key={item.title}
                  badge={item.tag}
                  detail={item.text}
                  label={item.title}
                  tone="routine"
                />
              ))}
            </div>
          </section>,
        ]
      : [
          <section className="shell-card" key="admissions-focus">
            <p className="eyebrow">Queue focus</p>
            <h2>{admissions.topQueueItem?.student ?? admissions.reviewSummary.student}</h2>
            <p className="section-copy">
              {admissions.topQueueItem?.nextAction ?? admissions.reviewSummary.nextAction}
            </p>
            <InfoList
              rows={[
                {
                  label: 'Risk',
                  value: admissions.topQueueItem
                    ? formatStatusLabel(admissions.topQueueItem.riskLevel)
                    : 'Routine',
                },
                {
                  label: 'Ready now',
                  value: String(admissions.readyToActivate.length),
                },
                {
                  label: 'Human review',
                  value: String(admissions.humanReviewCases.length),
                },
              ]}
            />
          </section>,
          <section className="shell-card" key="admissions-rules">
            <p className="eyebrow">Operating rules</p>
            <div className="status-list">
              {[guardrails[1], guardrails[3]].map((item) => (
                <StatusRow
                  key={item.title}
                  badge={item.tag}
                  detail={item.text}
                  label={item.title}
                  tone="routine"
                />
              ))}
            </div>
          </section>,
        ]

  const railSections =
    route.surface === 'applicant'
      ? [
          ...sharedRailSections,
          <section className="shell-card" key="applicant-state">
            <p className="eyebrow">Portal state</p>
            <h2>{applicant.summary.student}</h2>
            <p className="section-copy">
              {applicant.validation.valid
                ? 'Validated domain record driving the student-facing experience.'
                : applicant.validation.errors[0]}
            </p>
            <InfoList
              rows={[
                { label: 'Stage', value: formatStatusLabel(applicant.record.stage) },
                { label: 'Open actions', value: String(applicant.openItems.length) },
                { label: 'Alerts', value: String(applicant.alerts.length) },
              ]}
            />
          </section>,
        ]
      : [
          ...sharedRailSections,
          <section className="shell-card" key="ops-state">
            <p className="eyebrow">Operations health</p>
            <h2>Admissions wedge</h2>
            <p className="section-copy">
              Queue, case review, and activation all stay backed by the validated admissions flow.
            </p>
            <InfoList
              rows={[
                {
                  label: 'Schema-valid records',
                  value: `${admissions.flowPortfolio.validRecords}/${admissions.flowPortfolio.total}`,
                },
                {
                  label: 'Blocked cases',
                  value: String(admissions.flowPortfolio.blockedRecords),
                },
                {
                  label: 'Ready to activate',
                  value: String(admissions.readyToActivate.length),
                },
              ]}
            />
          </section>,
        ]

  return (
    <SurfaceShell
      currentPath={route.path}
      currentSurface={route.surface}
      eyebrow={
        route.surface === 'applicant' ? 'Student-facing surface' : 'Staff-facing surface'
      }
      railSections={railSections}
      routes={surfaceRoutes}
      sidebarSections={sidebarSections}
      surfaceOptions={surfaceOptions}
      supportingCopy={surfaceExperience.modeIntro}
      title={surfaceLabel}
      trustPills={surfaceExperience.trustPills}
    >
      <ActiveScreen applicant={applicant} admissions={admissions} />
    </SurfaceShell>
  )
}

function ApplicantOverviewScreen({ applicant }) {
  const readinessHighlights = [
    applicant.readiness[0],
    applicant.readiness[1],
    applicant.readiness[2],
    applicant.readiness[applicant.readiness.length - 1],
  ]

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Current record</p>
              <h2>{applicant.summary.student}</h2>
            </div>
            <StatusPill tone={getStatusTone(applicant.record.stage)}>
              {formatStatusLabel(applicant.record.stage)}
            </StatusPill>
          </div>
          <p className="card-copy">{applicant.summary.nextAction}</p>
          <div className="pill-row">
            <span className="neutral-pill">{applicant.record.program}</span>
            <span className="neutral-pill">{applicant.record.term}</span>
            <span className="neutral-pill">{formatStatusLabel(applicant.record.student.applicantType)}</span>
            <span className="neutral-pill">{applicant.record.student.email}</span>
          </div>
          <div className="metric-grid">
            <MetricTile
              detail={
                applicant.summary.nextStage
                  ? `Next: ${formatStatusLabel(applicant.summary.nextStage)}`
                  : 'Lifecycle complete'
              }
              label="Flow progress"
              value={`${applicant.summary.stageProgressPercent}%`}
            />
            <MetricTile
              detail="Checklist, hold, and staff follow-through still visible in one place."
              label="Active student actions"
              value={String(applicant.openItems.length)}
            />
            <MetricTile
              detail="Required records already verified against the domain contract."
              label="Verified documents"
              value={`${applicant.record.documents.filter((item) => item.status === 'verified').length}/${applicant.record.documents.length}`}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Readiness</p>
              <h2>What the portal can trust</h2>
            </div>
          </div>
          <div className="status-list">
            {readinessHighlights.map((item) => (
              <StatusRow
                key={item.label}
                badge={item.status}
                detail={item.detail}
                label={item.label}
                tone={getStatusTone(item.status)}
              />
            ))}
          </div>
        </article>
      </div>

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Next actions</p>
              <h2>What still needs attention</h2>
            </div>
          </div>
          {applicant.openItems.length > 0 ? (
            <div className="status-list">
              {applicant.openItems.map((item) => (
                <StatusRow
                  key={item.label + item.badge}
                  badge={item.badge}
                  detail={item.detail}
                  label={item.label}
                  tone={item.tone}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="The current validated record does not have remaining checklist, hold, or task items."
              title="No open actions"
            />
          )}
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Recent movement</p>
              <h2>Audit trail</h2>
            </div>
          </div>
          <AuditTimeline entries={applicant.record.auditLog} />
        </article>
      </div>
    </section>
  )
}

function ApplicantChecklistScreen({ applicant }) {
  const currentGateRows =
    applicant.nextStep.blockers.length > 0
      ? applicant.nextStep.blockers.map((blocker) => ({
          badge: blocker.severity,
          detail: `${formatStatusLabel(blocker.category)} gate`,
          label: blocker.label,
          tone: getStatusTone(blocker.severity),
        }))
      : [
          {
            badge: 'ready',
            detail: 'The validated record can move to the next stage without a contract change.',
            label: `Ready for ${formatStatusLabel(applicant.summary.nextStage ?? 'activated')}`,
            tone: 'ready',
          },
        ]

  const holdAndTaskRows = [
    ...buildHoldRows(applicant.record),
    ...buildTaskRows(applicant.record),
  ]

  return (
    <section className="screen-stack">
      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Documents</p>
              <h2>What is already on file</h2>
            </div>
          </div>
          <div className="status-list">
            {buildDocumentRows(applicant.record).map((item) => (
              <StatusRow
                key={item.label}
                badge={item.badge}
                detail={item.detail}
                label={item.label}
                tone={item.tone}
              />
            ))}
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Requirements</p>
              <h2>Checklist state</h2>
            </div>
          </div>
          <div className="status-list">
            {buildChecklistRows(applicant.record).map((item) => (
              <StatusRow
                key={item.label}
                badge={item.badge}
                detail={item.detail}
                label={item.label}
                tone={item.tone}
              />
            ))}
          </div>
        </article>
      </div>

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Operational follow-through</p>
              <h2>Holds and assigned work</h2>
            </div>
          </div>
          {holdAndTaskRows.length > 0 ? (
            <div className="status-list">
              {holdAndTaskRows.map((item) => (
                <StatusRow
                  key={item.label + item.badge}
                  badge={item.badge}
                  detail={item.detail}
                  label={item.label}
                  tone={item.tone}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="There are no open holds or unfinished staff tasks on this record."
              title="Nothing pending"
            />
          )}
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Current gate</p>
              <h2>What blocks the next move</h2>
            </div>
          </div>
          <p className="card-copy">{applicant.summary.nextAction}</p>
          <div className="status-list">
            {currentGateRows.map((item) => (
              <StatusRow
                key={item.label}
                badge={item.badge}
                detail={item.detail}
                label={item.label}
                tone={item.tone}
              />
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

function ApplicantJourneyScreen({ applicant }) {
  return (
    <section className="screen-stack">
      <article className="shell-card">
        <div className="card-header">
          <div>
            <p className="eyebrow">Progress path</p>
            <h2>Admissions to enrollment</h2>
          </div>
        </div>
        <StageTrack currentStage={applicant.record.stage} />
      </article>

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Promotion gates</p>
              <h2>Readiness by lifecycle point</h2>
            </div>
          </div>
          <div className="status-list">
            {applicant.readiness.slice(4).map((item) => (
              <StatusRow
                key={item.label}
                badge={item.status}
                detail={item.detail}
                label={item.label}
                tone={getStatusTone(item.status)}
              />
            ))}
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Timeline</p>
              <h2>Recorded changes</h2>
            </div>
          </div>
          <AuditTimeline entries={applicant.record.auditLog} />
        </article>
      </div>
    </section>
  )
}

function AdmissionsQueueScreen({ admissions }) {
  const criticalCount = admissions.operatorQueue.filter((item) => item.riskLevel === 'critical').length
  const elevatedCount = admissions.operatorQueue.filter((item) => item.riskLevel === 'elevated').length

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Portfolio health</p>
              <h2>Queue the real work, not dashboard filler</h2>
            </div>
            <StatusPill tone="pass">
              {admissions.flowPortfolio.validRecords}/{admissions.flowPortfolio.total} valid
            </StatusPill>
          </div>
          <p className="card-copy">
            Review, activation, and AI oversight all stay grounded in the validated admissions
            domain records already in the workspace.
          </p>
          <div className="metric-grid">
            <MetricTile
              detail="Cases still blocked by stage gates or missing prerequisites."
              label="Blocked cases"
              value={String(admissions.flowPortfolio.blockedRecords)}
            />
            <MetricTile
              detail="Validated records that can clear the final handoff now."
              label="Ready to activate"
              value={String(admissions.readyToActivate.length)}
            />
            <MetricTile
              detail="Records where staff review still needs to approve AI output."
              label="Needs human review"
              value={String(admissions.humanReviewCases.length)}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Morning focus</p>
              <h2>{admissions.topQueueItem?.student ?? 'No queue items'}</h2>
            </div>
          </div>
          <p className="card-copy">
            {admissions.topQueueItem?.nextAction ??
              'The operator queue is empty for the current validated records.'}
          </p>
          <InfoList
            rows={[
              { label: 'Critical risk', value: String(criticalCount) },
              { label: 'Elevated risk', value: String(elevatedCount) },
              { label: 'Routine risk', value: String(admissions.operatorQueue.length - criticalCount - elevatedCount) },
            ]}
          />
        </article>
      </div>

      <article className="shell-card">
        <div className="card-header">
          <div>
            <p className="eyebrow">Work queue</p>
            <h2>Cases to work next</h2>
          </div>
        </div>
        <div className="queue-list">
          {admissions.operatorQueue.map((item) => (
            <article className="queue-row" key={item.id}>
              <div className="queue-body">
                <strong>{item.student}</strong>
                <span>
                  {item.program} · {formatStatusLabel(item.stage)} · {item.term}
                </span>
                <span>{item.nextAction}</span>
              </div>
              <div className="queue-meta">
                <StatusPill tone={getStatusTone(item.riskLevel)}>{item.riskLevel}</StatusPill>
                <StatusPill tone={item.blockers > 0 ? 'blocked' : 'ready'}>
                  {item.blockers} blockers
                </StatusPill>
              </div>
            </article>
          ))}
        </div>
      </article>

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Ready now</p>
              <h2>Activation candidates</h2>
            </div>
          </div>
          {admissions.readyToActivate.length > 0 ? (
            <div className="status-list">
              {admissions.readyToActivate.map((item) => (
                <StatusRow
                  key={item.id}
                  badge="ready"
                  detail={item.summary.nextAction}
                  label={item.summary.student}
                  tone="ready"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="No records are currently ready for the final activation handoff."
              title="Nothing ready"
            />
          )}
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Review gates</p>
              <h2>AI still needs staff approval</h2>
            </div>
          </div>
          {admissions.humanReviewCases.length > 0 ? (
            <div className="status-list">
              {admissions.humanReviewCases.map((item) => (
                <StatusRow
                  key={item.id}
                  badge="review"
                  detail={item.alerts.find((alert) => alert.code === 'manual-review')?.label ?? item.summary.nextAction}
                  label={item.summary.student}
                  tone="warn"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="All records in the current sample set have approved AI output."
              title="No approval backlog"
            />
          )}
        </article>
      </div>
    </section>
  )
}

function AdmissionsCaseworkScreen({ admissions }) {
  const evidenceRows = [
    ...buildDocumentRows(admissions.reviewRecord),
    ...buildHoldRows(admissions.reviewRecord),
    ...buildTaskRows(admissions.reviewRecord),
  ]

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Casework focus</p>
              <h2>{admissions.reviewSummary.student}</h2>
            </div>
            <StatusPill tone={admissions.reviewValidation.valid ? 'pass' : 'blocked'}>
              {admissions.reviewValidation.valid ? 'Schema valid' : 'Schema fail'}
            </StatusPill>
          </div>
          <p className="card-copy">{admissions.reviewSummary.nextAction}</p>
          <div className="pill-row">
            <span className="neutral-pill">{admissions.reviewRecord.program}</span>
            <span className="neutral-pill">{admissions.reviewRecord.term}</span>
            <span className="neutral-pill">{formatStatusLabel(admissions.reviewRecord.priority)}</span>
            <span className="neutral-pill">{admissions.reviewRecord.id}</span>
          </div>
          <div className="metric-grid">
            <MetricTile
              detail="Composite urgency derived from blockers, open work, and AI confidence."
              label="Queue score"
              value={admissions.reviewQueueItem ? admissions.reviewQueueItem.score.toFixed(1) : '0.0'}
            />
            <MetricTile
              detail="Blockers on the next stage transition from the current review state."
              label="Stage blockers"
              value={String(admissions.reviewSummary.blockers.length)}
            />
            <MetricTile
              detail="Operational alerts still requiring human follow-through."
              label="Open alerts"
              value={String(admissions.reviewAlerts.length)}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Readiness</p>
              <h2>Case state by control point</h2>
            </div>
          </div>
          <div className="status-list">
            {admissions.reviewReadiness.map((item) => (
              <StatusRow
                key={item.label}
                badge={item.status}
                detail={item.detail}
                label={item.label}
                tone={getStatusTone(item.status)}
              />
            ))}
          </div>
        </article>
      </div>

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Alerts</p>
              <h2>What staff still need to resolve</h2>
            </div>
          </div>
          {admissions.reviewAlerts.length > 0 ? (
            <div className="status-list">
              {admissions.reviewAlerts.map((item) => (
                <StatusRow
                  key={item.code}
                  badge={item.severity}
                  detail={item.label}
                  label={formatStatusLabel(item.category)}
                  tone={getStatusTone(item.severity)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="There are no open operational alerts on this record."
              title="No active alerts"
            />
          )}
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Evidence</p>
              <h2>Documents, holds, and follow-through</h2>
            </div>
          </div>
          <div className="status-list">
            {evidenceRows.map((item) => (
              <StatusRow
                key={item.label + item.badge}
                badge={item.badge}
                detail={item.detail}
                label={item.label}
                tone={item.tone}
              />
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

function AdmissionsActivationScreen({ admissions }) {
  const completedIntegrations = Object.values(admissions.activationRecord.integrations).filter(
    (value) => value === 'complete',
  ).length
  const canActivate =
    admissions.activationRecord.stage !== 'activated' && admissions.activationPreview?.advanced
  const actionMessage = admissions.action?.message ?? null

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Activation candidate</p>
              <h2>{admissions.activationSummary.student}</h2>
            </div>
            <StatusPill tone={admissions.activationPreview.advanced ? 'pass' : 'blocked'}>
              {admissions.activationPreview.advanced ? 'Preview passes' : 'Preview blocked'}
            </StatusPill>
          </div>
          <p className="card-copy">
            {admissions.activationPreview.advanced
              ? 'This validated record can move from deposit paid to activated and append the expected audit entry.'
              : admissions.activationPreview.blockerMessages[0]}
          </p>
          <div className="pill-row">
            <span className="neutral-pill">{admissions.activationRecord.program}</span>
            <span className="neutral-pill">{admissions.activationRecord.term}</span>
            <span className="neutral-pill">{admissions.activationRecord.id}</span>
            <span className="neutral-pill">{formatStatusLabel(admissions.activationRecord.stage)}</span>
          </div>
          <div className="action-row">
            <button
              className="ghost-button"
              disabled={!canActivate || admissions.action?.status === 'pending'}
              onClick={admissions.onAdvanceActivation}
            >
              {admissions.activationRecord.stage === 'activated'
                ? 'Already activated'
                : admissions.action?.status === 'pending'
                  ? 'Advancing record'
                  : 'Run activation handoff'}
            </button>
            {actionMessage ? (
              <span className={`inline-message tone-${admissions.action?.status ?? 'info'}`}>
                {actionMessage}
              </span>
            ) : null}
          </div>
          <div className="metric-grid">
            <MetricTile
              detail="Critical downstream integrations complete for the activation point."
              label="Integrations complete"
              value={`${completedIntegrations}/4`}
            />
            <MetricTile
              detail="Operational alerts still attached to the activation candidate."
              label="Open alerts"
              value={String(admissions.activationAlerts.length)}
            />
            <MetricTile
              detail="Validated records across the portfolio that are also activation-ready."
              label="Ready across portfolio"
              value={String(admissions.readyToActivate.length)}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Downstream handoff</p>
              <h2>Integration state</h2>
            </div>
          </div>
          <div className="status-list">
            {buildIntegrationRows(admissions.activationRecord).map((item) => (
              <StatusRow
                key={item.label}
                badge={item.badge}
                detail={item.detail}
                label={item.label}
                tone={item.tone}
              />
            ))}
          </div>
        </article>
      </div>

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Readiness</p>
              <h2>Activation gate status</h2>
            </div>
          </div>
          <div className="status-list">
            {admissions.activationReadiness.slice(2).map((item) => (
              <StatusRow
                key={item.label}
                badge={item.status}
                detail={item.detail}
                label={item.label}
                tone={getStatusTone(item.status)}
              />
            ))}
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Audit preview</p>
              <h2>What the handoff writes</h2>
            </div>
          </div>
          <AuditTimeline entries={admissions.activationPreview.record.auditLog} />
        </article>
      </div>

      <article className="shell-card">
        <div className="card-header">
          <div>
            <p className="eyebrow">Ready now</p>
            <h2>Records that can clear activation</h2>
          </div>
        </div>
        <div className="status-list">
          {admissions.readyToActivate.map((item) => (
            <StatusRow
              key={item.id}
              badge="ready"
              detail={item.summary.nextAction}
              label={item.summary.student}
              tone="ready"
            />
          ))}
        </div>
      </article>
    </section>
  )
}

function MetricTile({ detail, label, value }) {
  return (
    <article className="metric-tile">
      <strong>{value}</strong>
      <span>{label}</span>
      <p>{detail}</p>
    </article>
  )
}

function StatusRow({ badge, detail, label, tone }) {
  return (
    <article className="status-row">
      <div className="status-body">
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      <StatusPill tone={tone}>{formatStatusLabel(badge)}</StatusPill>
    </article>
  )
}

function InfoList({ rows }) {
  return (
    <div className="info-list">
      {rows.map((row) => (
        <div className="info-row" key={row.label}>
          <span>{row.label}</span>
          <strong>{row.value}</strong>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ copy, title }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <span>{copy}</span>
    </div>
  )
}

function AuditTimeline({ entries }) {
  const timelineEntries = [...entries].reverse()

  return (
    <div className="timeline-list">
      {timelineEntries.map((entry) => (
        <article className="timeline-row" key={`${entry.type}-${entry.at}-${entry.to}`}>
          <span className="timeline-stamp">{formatDateTime(entry.at)}</span>
          <div className="timeline-body">
            <strong>{formatStatusLabel(entry.to)}</strong>
            <span>
              Moved from {formatStatusLabel(entry.from)} by {entry.actor}
            </span>
          </div>
        </article>
      ))}
    </div>
  )
}

function StageTrack({ currentStage }) {
  const currentIndex = applicationStages.indexOf(currentStage)

  return (
    <div className="stage-track">
      {applicationStages.map((stage, index) => {
        const isComplete = index < currentIndex
        const isCurrent = stage === currentStage
        const classes = [
          'stage-step',
          isComplete ? 'is-complete' : '',
          isCurrent ? 'is-current' : '',
        ]
          .filter(Boolean)
          .join(' ')

        return (
          <article className={classes} key={stage}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{formatStatusLabel(stage)}</strong>
            <small>{isCurrent ? 'Current' : isComplete ? 'Passed' : 'Upcoming'}</small>
          </article>
        )
      })}
    </div>
  )
}

function buildDocumentRows(record) {
  return record.documents.map((item) => ({
    badge: item.status,
    detail: `Updated ${formatDate(item.updatedAt)}`,
    label: formatStatusLabel(item.type),
    tone: getStatusTone(item.status),
  }))
}

function buildChecklistRows(record) {
  return record.checklist.map((item) => ({
    badge: item.status,
    detail: `Due ${formatDate(item.dueAt)}`,
    label: formatStatusLabel(item.code),
    tone: getStatusTone(item.status),
  }))
}

function buildHoldRows(record) {
  return record.holds.map((item) => ({
    badge: item.status,
    detail: item.reason,
    label: formatStatusLabel(item.code),
    tone: getStatusTone(item.status),
  }))
}

function buildTaskRows(record) {
  return record.tasks.map((item) => ({
    badge: item.status,
    detail: `Owner: ${formatStatusLabel(item.owner)}`,
    label: item.label,
    tone: getStatusTone(item.status),
  }))
}

function buildIntegrationRows(record) {
  return Object.entries(record.integrations).map(([key, value]) => ({
    badge: value,
    detail:
      value === 'complete'
        ? 'Ready for downstream handoff.'
        : 'Still needs completion before the lifecycle can move cleanly.',
    label: formatStatusLabel(key),
    tone: getStatusTone(value),
  }))
}

function formatStatusLabel(value) {
  if (!value) {
    return ''
  }

  if (stageLabels[value]) {
    return stageLabels[value]
  }

  if (labelOverrides[value]) {
    return labelOverrides[value]
  }

  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getStatusTone(value) {
  switch (value) {
    case 'activated':
    case 'cleared':
    case 'complete':
    case 'pass':
    case 'verified':
      return 'pass'
    case 'admitted':
    case 'deposit-paid':
    case 'ready':
      return 'ready'
    case 'critical':
    case 'urgent':
      return 'critical'
    case 'blocked':
    case 'fail':
    case 'failed':
    case 'high':
    case 'missing':
    case 'rejected':
      return 'blocked'
    case 'elevated':
      return 'elevated'
    case 'in-progress':
    case 'in-review':
    case 'medium':
    case 'open':
    case 'pending':
    case 'received':
    case 'review':
    case 'warn':
      return 'warn'
    default:
      return 'routine'
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(value))
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
  }).format(new Date(value))
}

export default App
