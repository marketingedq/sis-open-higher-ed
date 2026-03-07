import StatusPill from '../components/StatusPill.jsx'
import { formatStatusLabel } from './screenFormatting.js'

const displayStages = ['inquiry', 'applicant', 'review', 'admitted', 'deposit-paid', 'activated']

export function ApplicantOverviewScreen({ applicant }) {
  const readinessHighlights = [
    applicant.readiness[0],
    applicant.readiness[1],
    applicant.readiness[2],
    applicant.readiness[applicant.readiness.length - 1],
  ].filter(Boolean)
  const verifiedDocuments = applicant.record.documents.filter((item) => item.status === 'verified')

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
            <span className="neutral-pill">
              {formatStatusLabel(applicant.record.student.applicantType)}
            </span>
          </div>
          <div className="metric-grid">
            <MetricTile
              detail={
                applicant.summary.nextStage
                  ? `Next stage: ${formatStatusLabel(applicant.summary.nextStage)}`
                  : 'Lifecycle complete'
              }
              label="Progress"
              value={`${applicant.summary.stageProgressPercent}%`}
            />
            <MetricTile
              detail="Checklist items, holds, and assigned follow-through still visible to the student."
              label="Open items"
              value={String(applicant.openItems.length)}
            />
            <MetricTile
              detail="Verified records already safe to present in the portal."
              label="Verified docs"
              value={`${verifiedDocuments.length}/${applicant.record.documents.length}`}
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
                  key={`${item.type}-${item.code}`}
                  badge={item.status}
                  detail={item.label}
                  label={formatStatusLabel(item.code)}
                  tone={getStatusTone(item.status)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="The current record does not have open checklist items, holds, or staff tasks."
              title="Nothing is blocking this student"
            />
          )}
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Recent activity</p>
              <h2>Recorded movement</h2>
            </div>
          </div>
          <AuditTimeline entries={applicant.record.auditLog} />
        </article>
      </div>
    </section>
  )
}

export function ApplicantChecklistScreen({ applicant }) {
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
            detail: 'The current record can move without a contract change.',
            label: `Ready for ${formatStatusLabel(applicant.summary.nextStage ?? 'activated')}`,
            tone: 'ready',
          },
        ]
  const holdAndTaskRows = [...buildHoldRows(applicant.record), ...buildTaskRows(applicant.record)]
  const completeChecklistCount = applicant.record.checklist.filter(
    (item) => item.status === 'complete',
  ).length

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Checklist state</p>
              <h2>{applicant.summary.student}</h2>
            </div>
            <StatusPill tone={currentGateRows[0].tone}>{formatStatusLabel(currentGateRows[0].badge)}</StatusPill>
          </div>
          <p className="card-copy">{applicant.summary.nextAction}</p>
          <div className="metric-grid">
            <MetricTile
              detail="Verified or completed records already safe to rely on."
              label="Docs complete"
              value={`${applicant.record.documents.filter((item) => item.status === 'verified').length}/${applicant.record.documents.length}`}
            />
            <MetricTile
              detail="Checklist items cleared for the current lifecycle stage."
              label="Requirements complete"
              value={`${completeChecklistCount}/${applicant.record.checklist.length}`}
            />
            <MetricTile
              detail="Open holds and unfinished office work still attached to the record."
              label="Office follow-through"
              value={String(holdAndTaskRows.length)}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Current gate</p>
              <h2>What blocks the next move</h2>
            </div>
          </div>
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

      <div className="screen-grid">
        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Requirements</p>
              <h2>Documents and checklist</h2>
            </div>
          </div>
          <div className="detail-groups">
            <StatusGroup items={buildDocumentRows(applicant.record)} title="Documents on file" />
            <StatusGroup items={buildChecklistRows(applicant.record)} title="Checklist items" />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Office follow-through</p>
              <h2>Holds and assigned work</h2>
            </div>
          </div>
          {holdAndTaskRows.length > 0 ? (
            <div className="status-list">
              {holdAndTaskRows.map((item) => (
                <StatusRow
                  key={`${item.label}-${item.badge}-${item.detail}`}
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
              title="Nothing pending behind the scenes"
            />
          )}
        </article>
      </div>
    </section>
  )
}

export function ApplicantJourneyScreen({ applicant }) {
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
              <p className="eyebrow">Lifecycle checks</p>
              <h2>Readiness by stage</h2>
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

export function AdmissionsQueueScreen({ admissions, onOpenActivation, onOpenCasework }) {
  const criticalCount = admissions.operatorQueue.filter((item) => item.riskLevel === 'critical').length
  const elevatedCount = admissions.operatorQueue.filter((item) => item.riskLevel === 'elevated').length
  const routineCount = Math.max(
    admissions.operatorQueue.length - criticalCount - elevatedCount,
    0,
  )

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Portfolio health</p>
              <h2>Queue the work that needs a decision</h2>
            </div>
            <StatusPill tone="pass">
              {admissions.flowPortfolio.validRecords}/{admissions.flowPortfolio.total} valid
            </StatusPill>
          </div>
          <p className="card-copy">
            The queue, case review, and activation views stay on one workbench snapshot.
          </p>
          <div className="metric-grid">
            <MetricTile
              detail="Records still blocked by stage gates or missing prerequisites."
              label="Blocked cases"
              value={String(admissions.flowPortfolio.blockedRecords)}
            />
            <MetricTile
              detail="Validated records that can move into the final handoff now."
              label="Ready now"
              value={String(admissions.readyToActivate.length)}
            />
            <MetricTile
              detail="Cases where AI output still needs staff approval."
              label="Needs review"
              value={String(admissions.humanReviewCases.length)}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Next case</p>
              <h2>{admissions.topQueueItem?.student ?? 'No queued cases'}</h2>
            </div>
            <StatusPill tone={getStatusTone(admissions.topQueueItem?.riskLevel ?? 'routine')}>
              {formatStatusLabel(admissions.topQueueItem?.riskLevel ?? 'routine')}
            </StatusPill>
          </div>
          <p className="card-copy">
            {admissions.topQueueItem?.nextAction ??
              'The current sample does not have queued review work.'}
          </p>
          {admissions.topQueueItem ? (
            <div className="action-row">
              <button
                className="secondary-button"
                type="button"
                onClick={() => onOpenCasework?.(admissions.topQueueItem.id)}
              >
                Open casework
              </button>
            </div>
          ) : null}
          <InfoList
            rows={[
              { label: 'Critical', value: String(criticalCount) },
              { label: 'Elevated', value: String(elevatedCount) },
              { label: 'Routine', value: String(routineCount) },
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
        {admissions.operatorQueue.length > 0 ? (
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
                  <StatusPill tone={getStatusTone(item.riskLevel)}>
                    {formatStatusLabel(item.riskLevel)}
                  </StatusPill>
                  <StatusPill tone={item.blockers > 0 ? 'blocked' : 'ready'}>
                    {item.blockers} blockers
                  </StatusPill>
                  <button
                    className="link-button"
                    type="button"
                    onClick={() => onOpenCasework?.(item.id)}
                  >
                    Open case
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            copy="No queued records are available on the current workbench snapshot."
            title="Queue is clear"
          />
        )}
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
                  actionLabel="Open handoff"
                  badge="ready"
                  detail={item.summary.nextAction}
                  label={item.summary.student}
                  onAction={() => onOpenActivation?.(item.id)}
                  tone="ready"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="No records are ready for the final activation handoff."
              title="Nothing ready"
            />
          )}
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Human review</p>
              <h2>Cases still needing approval</h2>
            </div>
          </div>
          {admissions.humanReviewCases.length > 0 ? (
            <div className="status-list">
              {admissions.humanReviewCases.map((item) => (
                <StatusRow
                  key={item.id}
                  actionLabel="Open case"
                  badge="review"
                  detail={
                    item.alerts.find((alert) => alert.code === 'manual-review')?.label ??
                    item.summary.nextAction
                  }
                  label={item.summary.student}
                  onAction={() => onOpenCasework?.(item.id)}
                  tone="warn"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              copy="All records in the current sample have approved AI output."
              title="No review backlog"
            />
          )}
        </article>
      </div>
    </section>
  )
}

export function AdmissionsCaseworkScreen({ admissions, onOpenActivation }) {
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
              <p className="eyebrow">Casework</p>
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
            <span className="neutral-pill">
              {formatStatusLabel(admissions.reviewRecord.priority)}
            </span>
            <span className="neutral-pill">{admissions.reviewRecord.id}</span>
          </div>
          <div className="action-row">
            <button
              className="secondary-button"
              type="button"
              onClick={() => onOpenActivation?.(admissions.reviewRecord.id)}
            >
              Open activation view
            </button>
          </div>
          <div className="metric-grid">
            <MetricTile
              detail="Composite urgency built from blockers, open work, and AI confidence."
              label="Queue score"
              value={admissions.reviewQueueItem ? admissions.reviewQueueItem.score.toFixed(1) : '0.0'}
            />
            <MetricTile
              detail="Known blockers attached to the next stage transition."
              label="Stage blockers"
              value={String(admissions.reviewSummary.blockers.length)}
            />
            <MetricTile
              detail="Operational alerts still needing human follow-through."
              label="Open alerts"
              value={String(admissions.reviewAlerts.length)}
            />
          </div>
        </article>

        <article className="shell-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Readiness</p>
              <h2>Control points</h2>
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
              <h2>What still needs a decision</h2>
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
              <h2>Documents and follow-through</h2>
            </div>
          </div>
          <div className="status-list">
            {evidenceRows.map((item) => (
              <StatusRow
                key={`${item.label}-${item.badge}-${item.detail}`}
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

export function AdmissionsActivationScreen({ admissions, onOpenActivation }) {
  const activationRecord = admissions.activationRecord
  const completedIntegrations = Object.values(activationRecord.integrations).filter(
    (value) => value === 'complete',
  ).length
  const canActivate = activationRecord.stage !== 'activated' && admissions.activationPreview?.advanced

  return (
    <section className="screen-stack">
      <div className="screen-grid screen-grid-hero">
        <article className="shell-card hero-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Activation</p>
              <h2>{admissions.activationSummary.student}</h2>
            </div>
            <StatusPill tone={admissions.activationPreview.advanced ? 'pass' : 'blocked'}>
              {admissions.activationPreview.advanced ? 'Ready to hand off' : 'Blocked'}
            </StatusPill>
          </div>
          <p className="card-copy">
            {admissions.activationPreview.advanced
              ? 'This record can move from deposit paid to activated and write the expected audit entry.'
              : admissions.activationPreview.blockerMessages[0]}
          </p>
          <div className="pill-row">
            <span className="neutral-pill">{activationRecord.program}</span>
            <span className="neutral-pill">{activationRecord.term}</span>
            <span className="neutral-pill">{activationRecord.id}</span>
            <span className="neutral-pill">{formatStatusLabel(activationRecord.stage)}</span>
          </div>
          <div className="action-row">
            <button
              className="primary-button"
              disabled={!canActivate || admissions.action?.status === 'pending'}
              type="button"
              onClick={admissions.onAdvanceActivation}
            >
              {activationRecord.stage === 'activated'
                ? 'Already activated'
                : admissions.action?.status === 'pending'
                  ? 'Running handoff'
                  : 'Run activation handoff'}
            </button>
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
              detail="Validated records across the portfolio that are also ready."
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
            {buildIntegrationRows(activationRecord).map((item) => (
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
              <h2>Activation gate</h2>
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
            <h2>Other activation-ready records</h2>
          </div>
        </div>
        {admissions.readyToActivate.length > 0 ? (
          <div className="status-list">
            {admissions.readyToActivate.map((item) => (
              <StatusRow
                key={item.id}
                actionLabel="Open handoff"
                badge="ready"
                detail={item.summary.nextAction}
                label={item.summary.student}
                onAction={() => onOpenActivation?.(item.id)}
                tone="ready"
              />
            ))}
          </div>
        ) : (
          <EmptyState
            copy="No activation-ready records are available on the current workbench snapshot."
            title="Nothing else ready"
          />
        )}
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

function StatusGroup({ items, title }) {
  return (
    <section className="detail-group">
      <h3>{title}</h3>
      <div className="status-list">
        {items.map((item) => (
          <StatusRow
            key={`${item.label}-${item.badge}-${item.detail}`}
            badge={item.badge}
            detail={item.detail}
            label={item.label}
            tone={item.tone}
          />
        ))}
      </div>
    </section>
  )
}

function StatusRow({ actionLabel, badge, detail, label, onAction, tone }) {
  return (
    <article className="status-row">
      <div className="status-body">
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      <div className="status-meta">
        <StatusPill tone={tone}>{formatStatusLabel(badge)}</StatusPill>
        {actionLabel && onAction ? (
          <button className="link-button" type="button" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null}
      </div>
    </article>
  )
}

function InfoList({ rows }) {
  return (
    <div className="context-list">
      {rows.map((row) => (
        <div className="context-row" key={row.label}>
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

  if (timelineEntries.length === 0) {
    return <EmptyState copy="No audit entries are available for this record." title="No history yet" />
  }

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
  const currentIndex = displayStages.indexOf(currentStage)

  return (
    <div className="stage-track">
      {displayStages.map((stage, index) => {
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
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'No date'
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

function formatDateTime(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'No timestamp'
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
  }).format(date)
}
