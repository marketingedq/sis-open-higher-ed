import { startTransition, useEffect, useState } from 'react'
import './App.css'
import {
  advanceApplication,
  buildFlowPortfolio,
  buildFlowReadiness,
  buildOperationalAlerts,
  buildOperatorQueue,
  sampleApplications,
  summarizeApplication,
  validateApplicationRecord,
} from './domain/admissionsFlow.js'
import {
  builderSystem,
  experiences,
  guardrails,
  lifecyclePhases,
  marketVendors,
  modeOptions,
  parityRows,
  procurementChecklist,
  procurementTracks,
  productRoadmap,
  proofPoints,
} from './siteContent.js'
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

const workspaceTabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'flow', label: 'Admissions Flow' },
  { id: 'lifecycle', label: 'Lifecycle' },
  { id: 'parity', label: 'Parity' },
  { id: 'procurement', label: 'Procurement' },
  { id: 'delivery', label: 'Delivery' },
]

const validationCommands = ['npm run lint', 'npm run test', 'npm run build']

function App() {
  const [activeMode, setActiveMode] = useState('applicant')
  const [activePanel, setActivePanel] = useState('overview')
  const [themeChoice, setThemeChoice] = useState(loadStoredTheme)

  const runtimeTheme = buildTheme(themeChoice.colors)
  const themeLabel = getThemeLabel(themeChoice)
  const activeExperience = experiences[activeMode]
  const applicantRecord = sampleApplications[0]
  const operationsRecord = sampleApplications[1]
  const activeRecord = activeMode === 'applicant' ? applicantRecord : operationsRecord
  const activeSummary = summarizeApplication(activeRecord)
  const activeAlerts = buildOperationalAlerts(activeRecord)
  const activeValidation = validateApplicationRecord(activeRecord)
  const activeReadiness = buildFlowReadiness(activeRecord)
  const operatorQueue = buildOperatorQueue(sampleApplications)
  const activeQueueItem = operatorQueue.find((item) => item.id === activeRecord.id)
  const activeRiskLevel = activeQueueItem?.riskLevel ?? 'routine'
  const flowPortfolio = buildFlowPortfolio(sampleApplications)
  const nowCapabilities = parityRows.filter((row) => row.sisOpen === 'Now')
  const nextLifecycle = lifecyclePhases.filter((phase) => phase.status === 'Next')
  const laterLifecycle = lifecyclePhases.filter((phase) => phase.status === 'Later')
  const activationPreview = advanceApplication(
    applicantRecord,
    'activated',
    'registrar@institution.edu',
    '2026-03-07T15:00:00Z',
  )

  useEffect(() => {
    applyTheme(runtimeTheme)
    saveTheme(themeChoice)
  }, [runtimeTheme, themeChoice])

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

  return (
    <div className="workspace-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">SIS/OPEN</p>
          <h1>Minimal higher-ed admissions operating system.</h1>
          <p className="header-copy">
            Clean operator UX, configurable institutional themes, and auditable AI support bound
            to validated application records instead of generic dashboard noise.
          </p>
        </div>

        <div className="header-actions">
          <div className="mode-picker" role="group" aria-label="Product surface">
            {modeOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`mode-chip ${activeMode === option.id ? 'is-active' : ''}`}
                onClick={() => {
                  startTransition(() => setActiveMode(option.id))
                }}
              >
                <span>{option.label}</span>
                <small>{option.audience}</small>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="workspace-layout">
        <aside className="workspace-nav">
          <section className="nav-card">
            <p className="rail-label">Workspace</p>
            <div className="nav-stack">
              {workspaceTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`nav-button ${activePanel === tab.id ? 'is-active' : ''}`}
                  onClick={() => {
                    startTransition(() => setActivePanel(tab.id))
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </section>

          <section className="nav-card">
            <p className="rail-label">Current focus</p>
            <h2>{activeExperience.title}</h2>
            <p className="rail-copy">{activeExperience.heroText}</p>
            <div className="pill-row">
              {activeExperience.trustPills.map((pill) => (
                <span className="neutral-pill" key={pill}>
                  {pill}
                </span>
              ))}
            </div>
          </section>

          <section className="nav-card">
            <p className="rail-label">Guardrails</p>
            <div className="signal-list">
              {guardrails.map((item) => (
                <article className="signal-card" key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </article>
              ))}
            </div>
          </section>
        </aside>

        <main className="workspace-main">
          {activePanel === 'overview' && (
            <section className="panel-grid">
              <article className="panel-card panel-card-hero">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">{activeExperience.eyebrow}</p>
                    <h2>{activeExperience.title}</h2>
                  </div>
                  <span className="status-pill status-now">Primary wedge</span>
                </div>
                <p className="panel-copy">{activeExperience.modeIntro}</p>
                <div className="metric-grid">
                  {activeExperience.heroStats.map((item) => (
                    <article className="metric-card" key={item.label}>
                      <strong>{item.value}</strong>
                      <span>{item.label}</span>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">System health</p>
                    <h2>Validated portfolio snapshot</h2>
                  </div>
                </div>
                <div className="metric-grid metric-grid-compact">
                  <article className="metric-card">
                    <strong>{flowPortfolio.validRecords}/{flowPortfolio.total}</strong>
                    <span>Records pass schema validation</span>
                  </article>
                  <article className="metric-card">
                    <strong>{flowPortfolio.readyForActivation}</strong>
                    <span>Records can clear the activation gate now</span>
                  </article>
                  <article className="metric-card">
                    <strong>{flowPortfolio.needsHumanReview}</strong>
                    <span>Cases still need AI review approval</span>
                  </article>
                  <article className="metric-card">
                    <strong>{flowPortfolio.blockedRecords}</strong>
                    <span>Cases still have blocking workflow requirements</span>
                  </article>
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Why this wins</p>
                    <h2>Near-term differentiation</h2>
                  </div>
                </div>
                <div className="signal-list">
                  {proofPoints.map((point) => (
                    <article className="signal-card" key={point.title}>
                      <strong>{point.title}</strong>
                      <span>{point.text}</span>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Operational queue</p>
                    <h2>What the team should work first</h2>
                  </div>
                </div>
                <div className="queue-list">
                  {operatorQueue.slice(0, 3).map((item) => (
                    <article className="queue-row" key={item.id}>
                      <div className="queue-body">
                        <strong>{item.student}</strong>
                        <span>
                          {item.program} · {item.stage} · {item.term}
                        </span>
                        <span>{item.nextAction}</span>
                      </div>
                      <div className="queue-meta">
                        <span className="status-pill status-warn">{item.blockers} blockers</span>
                        <span className="neutral-pill">score {item.score.toFixed(1)}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Coverage now</p>
                    <h2>Capabilities already in scope</h2>
                  </div>
                </div>
                <div className="pill-row">
                  {nowCapabilities.map((row) => (
                    <span className="neutral-pill" key={row.capability}>
                      {row.capability}
                    </span>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Expansion path</p>
                    <h2>What comes next</h2>
                  </div>
                </div>
                <div className="split-list">
                  <div>
                    <h3>Next</h3>
                    <ul className="plain-list">
                      {nextLifecycle.map((phase) => (
                        <li key={phase.phase}>{phase.title}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3>Later</h3>
                    <ul className="plain-list">
                      {laterLifecycle.map((phase) => (
                        <li key={phase.phase}>{phase.title}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            </section>
          )}

          {activePanel === 'flow' && (
            <section className="panel-grid">
              <article className="panel-card panel-card-wide">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">{activeExperience.spotlight.label}</p>
                    <h2>{activeExperience.spotlight.title}</h2>
                  </div>
                  <span className={`status-pill status-${activeRiskLevel}`}>
                    {activeRiskLevel} risk
                  </span>
                </div>
                <p className="panel-copy">{activeExperience.spotlight.copy}</p>
                <div className="pill-row">
                  {activeExperience.spotlight.meta.map((item) => (
                    <span className="neutral-pill" key={item}>
                      {item}
                    </span>
                  ))}
                  <span className="neutral-pill">record {activeSummary.id}</span>
                  <span className="neutral-pill">stage {activeSummary.stage}</span>
                  {activeSummary.nextStage ? (
                    <span className="neutral-pill">next {activeSummary.nextStage}</span>
                  ) : (
                    <span className="neutral-pill">flow complete</span>
                  )}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Validated flow</p>
                    <h2>{activeSummary.student}</h2>
                  </div>
                  <span className={`status-pill status-${activeValidation.valid ? 'pass' : 'fail'}`}>
                    {activeValidation.valid ? 'Schema valid' : 'Schema fail'}
                  </span>
                </div>
                <p className="panel-copy">{activeSummary.nextAction}</p>
                <div className="readiness-list">
                  {activeReadiness.map((item) => (
                    <article className="readiness-row" key={item.label}>
                      <div className="readiness-body">
                        <strong>{item.label}</strong>
                        <span>{item.detail}</span>
                      </div>
                      <span className={`status-pill status-${item.status}`}>{item.status}</span>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">{activeExperience.panel.label}</p>
                    <h2>{activeExperience.panel.title}</h2>
                  </div>
                </div>
                <p className="panel-copy">{activeExperience.panel.copy}</p>
                <div className="timeline-stack">
                  {activeExperience.panel.items.map((item) => (
                    <div className="timeline-row" key={item.time + item.text}>
                      <strong>{item.time}</strong>
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Operational queue</p>
                    <h2>Priority ordering</h2>
                  </div>
                </div>
                <div className="queue-list">
                  {operatorQueue.map((item) => (
                    <article className="queue-row" key={item.id}>
                      <div className="queue-body">
                        <strong>{item.student}</strong>
                        <span>
                          {item.program} · {item.stage}
                        </span>
                        <span>{item.nextAction}</span>
                      </div>
                      <div className="queue-meta">
                        <span className={`status-pill status-${item.riskLevel}`}>{item.riskLevel}</span>
                        <span className="status-pill status-warn">{item.blockers} blockers</span>
                      </div>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card panel-card-wide">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">{activeExperience.feed.label}</p>
                    <h2>Recent movement</h2>
                  </div>
                </div>
                <div className="signal-list">
                  {activeExperience.feed.items.map((item) => (
                    <article className="signal-card" key={item.title}>
                      <strong>{item.title}</strong>
                      <span>{item.text}</span>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card panel-card-wide">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">{activeExperience.journeyKicker}</p>
                    <h2>{activeExperience.journeyTitle}</h2>
                  </div>
                </div>
                <p className="panel-copy">{activeExperience.journeyDescription}</p>
                <div className="journey-grid-simple">
                  {activeExperience.journey.map((step) => (
                    <article className="journey-mini-card" key={step.step}>
                      <span>{step.step}</span>
                      <strong>{step.title}</strong>
                      <p>{step.text}</p>
                    </article>
                  ))}
                </div>
              </article>
            </section>
          )}

          {activePanel === 'lifecycle' && (
            <section className="stacked-section">
              <div className="section-heading">
                <p className="panel-kicker">Student lifecycle</p>
                <h2>Coverage has to survive the whole student journey.</h2>
              </div>
              <div className="lifecycle-grid-simple">
                {lifecyclePhases.map((phase) => (
                  <article className="lifecycle-card-simple" key={phase.phase}>
                    <div className="panel-header">
                      <strong>{phase.phase}</strong>
                      <span className={`status-pill status-${phase.status.toLowerCase()}`}>
                        {phase.status}
                      </span>
                    </div>
                    <h3>{phase.title}</h3>
                    <p>
                      <strong>Student:</strong> {phase.studentMoment}
                    </p>
                    <p>
                      <strong>Institution:</strong> {phase.operatorWork}
                    </p>
                    <p>
                      <strong>Platform:</strong> {phase.platformNeed}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activePanel === 'parity' && (
            <section className="stacked-section">
              <div className="section-heading">
                <p className="panel-kicker">Market parity</p>
                <h2>Compete with today&apos;s leaders while staying cleaner and more configurable.</h2>
              </div>
              <div className="vendor-grid-simple">
                {marketVendors.map((vendor) => (
                  <article className="panel-card" key={vendor.name}>
                    <p className="panel-kicker">{vendor.name}</p>
                    <h2>{vendor.position}</h2>
                    <p className="panel-copy">{vendor.text}</p>
                  </article>
                ))}
              </div>
              <div className="table-card">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Capability</th>
                      <th scope="col">SIS/OPEN</th>
                      <th scope="col">Ellucian</th>
                      <th scope="col">Workday</th>
                      <th scope="col">Anthology</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parityRows.map((row) => (
                      <tr key={row.capability}>
                        <th scope="row">
                          <div className="table-title">{row.capability}</div>
                          <div className="table-note">{row.note}</div>
                        </th>
                        <td>
                          <span className={`status-pill status-${row.sisOpen.toLowerCase()}`}>
                            {row.sisOpen}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill status-${row.ellucian.toLowerCase()}`}>
                            {row.ellucian}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill status-${row.workday.toLowerCase()}`}>
                            {row.workday}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill status-${row.anthology.toLowerCase()}`}>
                            {row.anthology}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activePanel === 'procurement' && (
            <section className="stacked-section">
              <div className="section-heading">
                <p className="panel-kicker">Procurement readiness</p>
                <h2>Make the product legible to RFI, RFP, and RFQ evaluation.</h2>
              </div>
              <div className="procurement-grid-simple">
                {procurementTracks.map((track) => (
                  <article className="panel-card" key={track.stage}>
                    <div className="panel-header">
                      <strong>{track.stage}</strong>
                    </div>
                    <h2>{track.title}</h2>
                    <p className="panel-copy">{track.text}</p>
                    <ul className="plain-list">
                      {track.asks.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
              <div className="table-card">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col">RFI</th>
                      <th scope="col">RFP</th>
                      <th scope="col">RFQ</th>
                      <th scope="col">SIS/OPEN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {procurementChecklist.map((row) => (
                      <tr key={row.category}>
                        <th scope="row">
                          <div className="table-title">{row.category}</div>
                        </th>
                        <td>{row.rfi}</td>
                        <td>{row.rfp}</td>
                        <td>{row.rfq}</td>
                        <td>{row.sisOpen}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activePanel === 'delivery' && (
            <section className="panel-grid">
              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Production path</p>
                    <h2>Roadmap sequencing</h2>
                  </div>
                </div>
                <div className="signal-list">
                  {productRoadmap.map((item) => (
                    <article className="signal-card" key={item.phase}>
                      <strong>
                        {item.phase} · {item.title}
                      </strong>
                      <span>{item.text}</span>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Codex operations</p>
                    <h2>Long-running delivery model</h2>
                  </div>
                </div>
                <div className="signal-list">
                  {builderSystem.map((item) => (
                    <article className="signal-card" key={item.title}>
                      <strong>{item.title}</strong>
                      <span>{item.text}</span>
                    </article>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Validation contract</p>
                    <h2>Promotion gate</h2>
                  </div>
                </div>
                <div className="signal-list">
                  {validationCommands.map((command) => (
                    <article className="signal-card" key={command}>
                      <strong>{command}</strong>
                      <span>Runs before worker output is promoted into `main`.</span>
                    </article>
                  ))}
                  <article className="signal-card">
                    <strong>Activation preview</strong>
                    <span>
                      {activationPreview.advanced
                        ? 'The reference applicant can move from deposit-paid to activated with an audit entry.'
                        : activationPreview.blockers[0]}
                    </span>
                  </article>
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">GitLab control plane</p>
                    <h2>Remote orchestration status</h2>
                  </div>
                </div>
                <div className="signal-list">
                  <article className="signal-card">
                    <strong>Mainline policy</strong>
                    <span>Workers stay in isolated branches and worktrees. Promotion remains a reviewed action.</span>
                  </article>
                  <article className="signal-card">
                    <strong>Remote readiness</strong>
                    <span>Push `main` plus worker branches once `origin` exists. The repo is prepared but credentials are still required.</span>
                  </article>
                  <article className="signal-card">
                    <strong>Session contract</strong>
                    <span>Each unattended run leaves JSON events, a final summary, and metadata for later review in GitLab or locally.</span>
                  </article>
                </div>
              </article>

              <article className="panel-card panel-card-wide">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Execution contract</p>
                    <h2>Unattended worker command</h2>
                  </div>
                </div>
                <pre className="code-panel">
                  <code>{`codex -a never --dangerously-bypass-approvals-and-sandbox exec \\
  -C "$WORKTREE" --json -o "$RUN_DIR/final.md" -`}</code>
                </pre>
              </article>
            </section>
          )}
        </main>

        <aside className="workspace-rail">
          <section className="rail-card">
            <div className="panel-header">
              <div>
                <p className="rail-label">Theme controls</p>
                <h2>{themeLabel}</h2>
              </div>
              <button className="ghost-button" type="button" onClick={resetTheme}>
                Reset
              </button>
            </div>

            <div className="preset-grid">
              {themePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-button ${themeChoice.presetId === preset.id ? 'is-active' : ''}`}
                  onClick={() => choosePreset(preset.id)}
                >
                  <span>{preset.label}</span>
                  <span
                    className="preset-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${preset.colors.background}, ${preset.colors.accent})`,
                    }}
                  />
                </button>
              ))}
            </div>

            <div className="color-grid">
              {themeFields.map((field) => (
                <label className="color-field" key={field.id}>
                  <span>{field.label}</span>
                  <input
                    type="color"
                    value={themeChoice.colors[field.id]}
                    onChange={(event) => updateTheme(field.id, event.target.value)}
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="rail-card">
            <p className="rail-label">Active flow state</p>
            <h2>{activeSummary.student}</h2>
            <p className="rail-copy">{activeSummary.nextAction}</p>
            <div className="signal-list">
              <article className="signal-card">
                <strong>Stage</strong>
                <span>{activeSummary.stage}</span>
              </article>
              <article className="signal-card">
                <strong>Blockers</strong>
                <span>{activeSummary.blockers.length}</span>
              </article>
              <article className="signal-card">
                <strong>Alerts</strong>
                <span>{activeAlerts.length}</span>
              </article>
            </div>
          </section>

          <section className="rail-card">
            <p className="rail-label">Delivery health</p>
            <div className="signal-list">
              <article className="signal-card">
                <strong>Schema coverage</strong>
                <span>
                  {flowPortfolio.validRecords}/{flowPortfolio.total} sample records validate cleanly.
                </span>
              </article>
              <article className="signal-card">
                <strong>Operator urgency</strong>
                <span>{operatorQueue[0]?.student} is currently top of the queue.</span>
              </article>
              <article className="signal-card">
                <strong>Activation path</strong>
                <span>
                  {activationPreview.advanced ? 'Reference activation passes.' : 'Reference activation is blocked.'}
                </span>
              </article>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default App
