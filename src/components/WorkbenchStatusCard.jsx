import StatusPill from './StatusPill.jsx'

function formatTimestamp(value) {
  if (!value) {
    return null
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
  }).format(date)
}

function resolveStatus({ error, loading, refreshing }) {
  if (error) {
    return {
      detail: error.message,
      label: 'Attention',
      tone: 'blocked',
    }
  }

  if (loading || refreshing) {
    return {
      detail: 'Syncing the latest workbench snapshot through the local API seam.',
      label: 'Syncing',
      tone: 'warn',
    }
  }

  return {
    detail: 'Snapshot is current and ready for route changes or operator actions.',
    label: 'Current',
    tone: 'pass',
  }
}

function WorkbenchStatusCard({ error, lastUpdatedAt, loading, onRefresh, refreshing }) {
  const status = resolveStatus({ error, loading, refreshing })
  const timestamp = formatTimestamp(lastUpdatedAt)

  return (
    <section className="shell-card workbench-status">
      <div className="card-header">
        <div>
          <p className="eyebrow">Workbench</p>
          <h2>Status</h2>
        </div>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
      </div>
      <p className="section-copy">{status.detail}</p>
      <div className="context-list">
        <div className="context-row">
          <span>Last sync</span>
          <strong>{timestamp ?? 'Waiting for first load'}</strong>
        </div>
      </div>
      <div className="action-row">
        <button
          className="secondary-button"
          disabled={loading || refreshing}
          type="button"
          onClick={onRefresh}
        >
          {refreshing ? 'Refreshing' : 'Refresh snapshot'}
        </button>
      </div>
    </section>
  )
}

export default WorkbenchStatusCard
