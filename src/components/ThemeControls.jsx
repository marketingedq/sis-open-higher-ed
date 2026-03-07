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
    <details className="shell-card theme-panel">
      <summary className="theme-summary">
        <div>
          <p className="eyebrow">Theme</p>
          <h2>{themeLabel}</h2>
        </div>
        <span className="neutral-pill">Adjust</span>
      </summary>

      <div className="theme-panel-body">
        <div className="card-header">
          <p className="section-copy">Presets and color overrides stay available, but tucked away.</p>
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
      </div>
    </details>
  )
}

export default ThemeControls
