import { startTransition, useState } from 'react'
import './App.css'
import {
  builderSystem,
  coreEntities,
  experiences,
  guardrails,
  integrationPoints,
  lifecyclePhases,
  marketVendors,
  modeOptions,
  parityRows,
  procurementChecklist,
  procurementTracks,
  productRoadmap,
  proofPoints,
} from './siteContent.js'

function App() {
  const [activeMode, setActiveMode] = useState('applicant')
  const activeExperience = experiences[activeMode]

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#overview">
          <span className="brand-mark">SIS/OPEN</span>
          <span className="brand-copy">Higher-ed admissions operating system</span>
        </a>

        <nav className="topbar-nav" aria-label="Primary">
          <a className="nav-link" href="#workflows">
            Workflows
          </a>
          <a className="nav-link" href="#lifecycle">
            Lifecycle
          </a>
          <a className="nav-link" href="#parity">
            Parity
          </a>
          <a className="nav-link" href="#procurement">
            Procurement
          </a>
          <a className="nav-link" href="#builder">
            Builder loop
          </a>
        </nav>

        <a className="topbar-link" href="#builder">
          Open runbook
        </a>
      </header>

      <main>
        <section className="hero" id="overview">
          <div className="hero-copy">
            <p className="eyebrow">{activeExperience.eyebrow}</p>
            <h1>{activeExperience.title}</h1>
            <p className="hero-text">{activeExperience.heroText}</p>

            <div className="mode-switcher">
              <div className="mode-switcher-top">
                <div>
                  <p className="mode-switcher-label">Primary surfaces</p>
                  <p className="mode-caption">{activeExperience.modeIntro}</p>
                </div>
                <p className="mode-note">Mid-market colleges and universities first.</p>
              </div>

              <div
                className="mode-tabs"
                role="group"
                aria-label="Higher-ed admissions prototype surface"
              >
                {modeOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`mode-tab ${activeMode === option.id ? 'is-active' : ''}`}
                    aria-pressed={activeMode === option.id}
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

            <div className="hero-actions">
              <a className="button button-primary" href="#workflows">
                {activeExperience.primaryCta}
              </a>
              <a className="button button-secondary" href="#guardrails">
                {activeExperience.secondaryCta}
              </a>
            </div>

            <ul className="hero-stats" aria-label={`${activeExperience.eyebrow} highlights`}>
              {activeExperience.heroStats.map((item) => (
                <li className="hero-stat" key={item.label}>
                  <strong>{item.value}</strong>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="hero-preview">
            <div
              className={`preview-window ${
                activeMode === 'applicant'
                  ? 'preview-window-applicant'
                  : 'preview-window-operations'
              }`}
            >
              <div className="preview-top">
                <div className="window-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="preview-status">{activeExperience.previewStatus}</div>
              </div>

              <div className="preview-body">
                <div className="preview-column">
                  <article className="spotlight-card">
                    <div>
                      <p className="card-label">{activeExperience.spotlight.label}</p>
                      <h2>{activeExperience.spotlight.title}</h2>
                      <p className="card-copy">{activeExperience.spotlight.copy}</p>
                    </div>

                    <div className="chip-row">
                      {activeExperience.spotlight.meta.map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </div>
                  </article>

                  <div className="mini-grid">
                    {activeExperience.miniCards.map((card) => (
                      <article className="mini-card" key={card.label}>
                        <p className="card-label">{card.label}</p>
                        <strong>{card.value}</strong>
                        <span>{card.text}</span>
                      </article>
                    ))}
                  </div>
                </div>

                <div className="preview-column">
                  <article className="timeline-card">
                    <div className="timeline-head">
                      <div className="timeline-ring">
                        <span>{activeExperience.panel.ringValue}</span>
                      </div>
                      <div>
                        <p className="card-label">{activeExperience.panel.label}</p>
                        <h3>{activeExperience.panel.title}</h3>
                        <p className="card-copy">{activeExperience.panel.copy}</p>
                      </div>
                    </div>

                    <div className="timeline-list">
                      {activeExperience.panel.items.map((item) => (
                        <div className="timeline-item" key={item.time + item.text}>
                          <strong>{item.time}</strong>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>
                  </article>

                  <article className="feed-card">
                    <p className="card-label">{activeExperience.feed.label}</p>
                    <div className="feed-list">
                      {activeExperience.feed.items.map((item) => (
                        <div className="feed-item" key={item.title}>
                          <strong>{item.title}</strong>
                          <span>{item.text}</span>
                        </div>
                      ))}
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip" aria-label="Solution coverage">
          {activeExperience.trustPills.map((pill) => (
            <span className="trust-pill" key={pill}>
              {pill}
            </span>
          ))}
        </section>

        <section className="section" id="proof">
          <div className="section-header">
            <p className="section-kicker">Why switch</p>
            <h2>Beat incumbents where admissions teams actually lose time.</h2>
            <p className="section-description">
              The wedge is not generic SIS breadth. It is shorter time-to-enrolled,
              fewer manual touches, and a cleaner operator experience from submission
              through activation.
            </p>
          </div>

          <div className="insight-grid">
            {proofPoints.map((point) => (
              <article className="insight-card" key={point.title}>
                <p className="card-label">{point.label}</p>
                <h3>{point.title}</h3>
                <p>{point.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="workflows">
          <div className="section-header">
            <p className="section-kicker">Workflow system</p>
            <h2>{activeExperience.modulesHeading}</h2>
            <p className="section-description">{activeExperience.modulesDescription}</p>
          </div>

          <div className="module-grid">
            {activeExperience.modules.map((module) => (
              <article className="module-card" key={module.index}>
                <span className="module-index">{module.index}</span>
                <p className="module-tag">{module.tag}</p>
                <h3>{module.title}</h3>
                <p>{module.description}</p>
              </article>
            ))}
          </div>

          <div className="journey-panel">
            <div className="journey-copy">
              <p className="section-kicker">{activeExperience.journeyKicker}</p>
              <h2>{activeExperience.journeyTitle}</h2>
              <p className="section-description">{activeExperience.journeyDescription}</p>
            </div>

            <div className="journey-grid">
              {activeExperience.journey.map((step) => (
                <article className="journey-card" key={step.step}>
                  <span className="journey-step">{step.step}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="guardrails">
          <div className="section-header">
            <p className="section-kicker">AI guardrails</p>
            <h2>AI-native only matters if every recommendation is auditable.</h2>
            <p className="section-description">
              Copilot behavior is part of the product contract. Outputs stay tied to source
              records, human approval, role permissions, and deterministic fallback paths.
            </p>
          </div>

          <div className="guardrail-grid">
            {guardrails.map((item) => (
              <article className="guardrail-card" key={item.title}>
                <p className="guardrail-tag">{item.tag}</p>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="lifecycle">
          <div className="section-header">
            <p className="section-kicker">Student lifecycle</p>
            <h2>Map the full higher-ed lifecycle now, even if the product enters through one wedge.</h2>
            <p className="section-description">
              The system has to grow from prospect to alumnus without breaking its data model or
              workflow logic. The current focus is admissions through activation, but parity with
              the market eventually requires coverage across the full student journey.
            </p>
          </div>

          <div className="lifecycle-grid">
            {lifecyclePhases.map((phase) => (
              <article className="lifecycle-card" key={phase.phase}>
                <div className="lifecycle-head">
                  <span className="journey-step">{phase.phase}</span>
                  <span className={`status-pill status-${phase.status.toLowerCase()}`}>
                    {phase.status}
                  </span>
                </div>
                <h3>{phase.title}</h3>
                <div className="lifecycle-copy">
                  <p>
                    <strong>Student:</strong> {phase.studentMoment}
                  </p>
                  <p>
                    <strong>Institution:</strong> {phase.operatorWork}
                  </p>
                  <p>
                    <strong>Platform:</strong> {phase.platformNeed}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="parity">
          <div className="section-header">
            <p className="section-kicker">Market parity</p>
            <h2>Parity means matching current lifecycle coverage while winning on workflow clarity.</h2>
            <p className="section-description">
              The leaders already market broad student lifecycle coverage. The near-term strategy
              is to beat them in admissions-to-enrollment operations while making the expansion path
              toward registrar, advising, and retention explicit.
            </p>
          </div>

          <div className="vendor-grid">
            {marketVendors.map((vendor) => (
              <article className="vendor-card" key={vendor.name}>
                <p className="guardrail-tag">{vendor.name}</p>
                <h3>{vendor.position}</h3>
                <p>{vendor.text}</p>
              </article>
            ))}
          </div>

          <div className="parity-panel">
            <div className="panel-header">
              <h3>Coverage matrix</h3>
              <p>
                Vendor columns reflect currently marketed coverage from official vendor materials.
                They are not a quality judgment. SIS/OPEN states the intended build sequence.
              </p>
            </div>

            <div className="parity-table-wrap">
              <table className="parity-table">
                <thead>
                  <tr>
                    <th scope="col">Capability</th>
                    <th scope="col">Lifecycle</th>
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
                        <div className="parity-cell-title">{row.capability}</div>
                        <div className="parity-cell-note">{row.note}</div>
                      </th>
                      <td>{row.lifecycle}</td>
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
          </div>
        </section>

        <section className="section" id="procurement">
          <div className="section-header">
            <p className="section-kicker">RFI / RFP / RFQ</p>
            <h2>Parity also means being legible to the procurement process that selects these systems.</h2>
            <p className="section-description">
              Higher-ed buyers do not evaluate SIS platforms on feature marketing alone. They run
              discovery, scored requirements, commercial qualification, and implementation scrutiny.
              SIS/OPEN needs a product story that survives all three phases.
            </p>
          </div>

          <div className="procurement-grid">
            {procurementTracks.map((track) => (
              <article className="procurement-card" key={track.stage}>
                <div className="lifecycle-head">
                  <span className="journey-step">{track.stage}</span>
                </div>
                <h3>{track.title}</h3>
                <p>{track.text}</p>
                <ul className="procurement-list">
                  {track.asks.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="parity-panel">
            <div className="panel-header">
              <h3>Procurement readiness matrix</h3>
              <p>
                This matrix translates the product strategy into the categories buyers usually score
                during RFI, RFP, and RFQ processes for enterprise student systems.
              </p>
            </div>

            <div className="parity-table-wrap">
              <table className="parity-table">
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">RFI</th>
                    <th scope="col">RFP</th>
                    <th scope="col">RFQ</th>
                    <th scope="col">SIS/OPEN stance</th>
                  </tr>
                </thead>
                <tbody>
                  {procurementChecklist.map((row) => (
                    <tr key={row.category}>
                      <th scope="row">
                        <div className="parity-cell-title">{row.category}</div>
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
          </div>
        </section>

        <section className="section" id="platform">
          <div className="section-header">
            <p className="section-kicker">Platform contracts</p>
            <h2>Design the wedge so it expands into the full higher-ed SIS.</h2>
            <p className="section-description">
              Stable entities and coexistence integrations keep the first product slice usable
              now without blocking the later registrar and advising roadmap.
            </p>
          </div>

          <div className="platform-grid">
            <div className="platform-panel">
              <div className="panel-header">
                <h3>Core entities</h3>
                <p>These objects need to stay clean because later modules build on them.</p>
              </div>
              <div className="entity-grid">
                {coreEntities.map((entity) => (
                  <article className="entity-card" key={entity.name}>
                    <h4>{entity.name}</h4>
                    <p>{entity.text}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="platform-panel">
              <div className="panel-header">
                <h3>Institution fit</h3>
                <p>
                  Initial rollout assumes coexistence with incumbent systems while the wedge proves
                  throughput and user experience gains.
                </p>
              </div>
              <div className="integration-grid">
                {integrationPoints.map((item) => (
                  <article className="integration-card" key={item.title}>
                    <h4>{item.title}</h4>
                    <p>{item.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section builder-section" id="builder">
          <div className="section-header">
            <p className="section-kicker">Builder loop</p>
            <h2>Run the project with one orchestrator and isolated long-running workers.</h2>
            <p className="section-description">
              The operating model mirrors the product strategy: one attended control plane,
              multiple scoped workers, Git isolation, and explicit promotion gates.
            </p>
          </div>

          <div className="builder-grid">
            <div className="builder-panel">
              <div className="panel-header">
                <h3>Product roadmap</h3>
                <p>Roadmap sequencing stays anchored to the admissions-to-enrollment wedge.</p>
              </div>
              <div className="roadmap-list">
                {productRoadmap.map((item) => (
                  <article className="roadmap-card" key={item.phase}>
                    <span>{item.phase}</span>
                    <h4>{item.title}</h4>
                    <p>{item.text}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="builder-panel">
              <div className="panel-header">
                <h3>Unattended Codex model</h3>
                <p>Every worker lives in its own worktree, writes logs, and stops at review gates.</p>
              </div>
              <div className="builder-card-grid">
                {builderSystem.map((item) => (
                  <article className="builder-card" key={item.title}>
                    <p className="guardrail-tag">{item.label}</p>
                    <h4>{item.title}</h4>
                    <p>{item.text}</p>
                  </article>
                ))}
              </div>

              <article className="code-card">
                <p className="card-label">Worker command</p>
                <pre>
                  <code>{`codex --config sandbox_workspace_write.network_access=true -a never exec \\
  --sandbox workspace-write -C "$WORKTREE" --json -o "$RUN_DIR/final.md" -`}</code>
                </pre>
              </article>
            </div>
          </div>
        </section>

        <section className="cta-banner">
          <div>
            <p className="section-kicker section-kicker-light">Current direction</p>
            <h2>{activeExperience.ctaTitle}</h2>
            <p>{activeExperience.ctaText}</p>
          </div>

          <div className="cta-actions">
            <a className="button button-light" href="#platform">
              Review platform contracts
            </a>
            <a className="button button-outline" href="#builder">
              Open operator loop
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>Open-source higher-ed admissions prototype. Mid-market first. Human-reviewed AI actions only.</p>
      </footer>
    </div>
  )
}

export default App
