function ThemeControls({
  onChoosePreset,
  onReset,
  onUpdateTheme,
  themeChoice,
  themeFields,
  themeLabel,
  themePresets,
}) {
  return (
    <section className="shell-card">
      <div className="card-header">
        <div>
          <p className="eyebrow">Theme controls</p>
          <h2>{themeLabel}</h2>
        </div>
        <button className="ghost-button" type="button" onClick={onReset}>
          Reset
        </button>
      </div>

      <div className="preset-grid">
        {themePresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`preset-button ${themeChoice.presetId === preset.id ? 'is-active' : ''}`}
            onClick={() => onChoosePreset(preset.id)}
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
              onChange={(event) => onUpdateTheme(field.id, event.target.value)}
            />
          </label>
        ))}
      </div>
    </section>
  )
}

export default ThemeControls
