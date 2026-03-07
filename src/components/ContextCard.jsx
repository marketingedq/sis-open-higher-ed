function ContextCard({ copy, eyebrow, rows, title }) {
  return (
    <section className="shell-card">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      <p className="section-copy">{copy}</p>

      <div className="context-list">
        {rows.map((row) => (
          <div className="context-row" key={row.label}>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
        ))}
      </div>
    </section>
  )
}

export default ContextCard
