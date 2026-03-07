function WorkbenchSelectCard({
  description,
  disabled = false,
  label,
  onChange,
  options,
  title,
  value,
}) {
  const selectedOption = options.find((option) => option.value === value) ?? null

  return (
    <section className="shell-card">
      <p className="eyebrow">{label}</p>
      <h2>{title}</h2>
      <p className="section-copy">{description}</p>

      {options.length > 0 ? (
        <>
          <label className="selection-field">
            <span className="selection-label">Record</span>
            <select
              disabled={disabled}
              onChange={(event) => onChange?.(event.target.value)}
              value={value}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {selectedOption?.note ? <p className="selection-note">{selectedOption.note}</p> : null}
        </>
      ) : (
        <div className="empty-state">
          <strong>No records available</strong>
          <span>The current snapshot does not have records for this route yet.</span>
        </div>
      )}
    </section>
  )
}

export default WorkbenchSelectCard
