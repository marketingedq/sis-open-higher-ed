const basePresets = [
  {
    id: 'linen',
    label: 'Linen',
    colors: {
      background: '#f3efe8',
      surface: '#fffdf9',
      ink: '#16212b',
      accent: '#8f4d2f',
    },
  },
  {
    id: 'slate',
    label: 'Slate',
    colors: {
      background: '#edf1f4',
      surface: '#ffffff',
      ink: '#102033',
      accent: '#335f8f',
    },
  },
  {
    id: 'sage',
    label: 'Sage',
    colors: {
      background: '#eef2ed',
      surface: '#fbfdfb',
      ink: '#17261f',
      accent: '#3e6a57',
    },
  },
  {
    id: 'graphite',
    label: 'Graphite',
    colors: {
      background: '#eff0f2',
      surface: '#fbfbfc',
      ink: '#191d24',
      accent: '#4b5e79',
    },
  },
]

export const themeFields = [
  { id: 'background', label: 'Background' },
  { id: 'surface', label: 'Surface' },
  { id: 'ink', label: 'Text' },
  { id: 'accent', label: 'Accent' },
]

export const themeStorageKey = 'sis-open-theme'

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum)
}

function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

function hexToRgb(hex) {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  }
}

function toHex(value) {
  return clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')
}

function mixHex(colorA, colorB, ratio) {
  const first = hexToRgb(colorA)
  const second = hexToRgb(colorB)
  const blend = clamp(ratio, 0, 1)

  return `#${toHex(first.r * (1 - blend) + second.r * blend)}${toHex(
    first.g * (1 - blend) + second.g * blend,
  )}${toHex(first.b * (1 - blend) + second.b * blend)}`
}

function withAlpha(hex, alpha) {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`
}

export function buildTheme(colors) {
  const background = colors.background
  const surface = colors.surface
  const ink = colors.ink
  const accent = colors.accent

  return {
    background,
    surface,
    surfaceAlt: mixHex(surface, background, 0.42),
    ink,
    muted: withAlpha(ink, 0.68),
    line: withAlpha(ink, 0.12),
    accent,
    accentSoft: withAlpha(accent, 0.12),
    accentSurface: mixHex(accent, surface, 0.84),
    accentContrast: mixHex('#ffffff', accent, 0.12),
    shadow: withAlpha(ink, 0.08),
  }
}

export const themePresets = basePresets.map((preset) => ({
  ...preset,
  runtime: buildTheme(preset.colors),
}))

export const defaultThemeChoice = {
  presetId: themePresets[0].id,
  colors: { ...themePresets[0].colors },
}

export function getPresetChoice(presetId) {
  const match = themePresets.find((preset) => preset.id === presetId) ?? themePresets[0]

  return {
    presetId: match.id,
    colors: { ...match.colors },
  }
}

export function getThemeLabel(choice) {
  const match = themePresets.find((preset) => preset.id === choice.presetId)
  if (!match) {
    return 'Custom'
  }

  const isPreset =
    match.colors.background === choice.colors.background &&
    match.colors.surface === choice.colors.surface &&
    match.colors.ink === choice.colors.ink &&
    match.colors.accent === choice.colors.accent

  return isPreset ? match.label : 'Custom'
}

export function applyTheme(theme) {
  const root = document.documentElement

  root.style.setProperty('--theme-bg', theme.background)
  root.style.setProperty('--theme-surface', theme.surface)
  root.style.setProperty('--theme-surface-alt', theme.surfaceAlt)
  root.style.setProperty('--theme-accent', theme.accent)
  root.style.setProperty('--theme-accent-soft', theme.accentSoft)
  root.style.setProperty('--theme-accent-surface', theme.accentSurface)
  root.style.setProperty('--theme-accent-contrast', theme.accentContrast)
  root.style.setProperty('--theme-ink', theme.ink)
  root.style.setProperty('--theme-muted', theme.muted)
  root.style.setProperty('--theme-line', theme.line)
  root.style.setProperty('--theme-shadow', theme.shadow)
}

export function loadStoredTheme() {
  if (typeof window === 'undefined') {
    return { ...defaultThemeChoice, colors: { ...defaultThemeChoice.colors } }
  }

  const rawValue = window.localStorage.getItem(themeStorageKey)
  if (!rawValue) {
    return { ...defaultThemeChoice, colors: { ...defaultThemeChoice.colors } }
  }

  try {
    const parsed = JSON.parse(rawValue)
    const colors = parsed?.colors

    if (
      isHexColor(colors?.background) &&
      isHexColor(colors?.surface) &&
      isHexColor(colors?.ink) &&
      isHexColor(colors?.accent)
    ) {
      return {
        presetId:
          typeof parsed?.presetId === 'string' ? parsed.presetId : defaultThemeChoice.presetId,
        colors,
      }
    }

    if (
      isHexColor(parsed?.background) &&
      isHexColor(parsed?.surface) &&
      isHexColor(parsed?.ink) &&
      isHexColor(parsed?.accent)
    ) {
      return {
        presetId: defaultThemeChoice.presetId,
        colors: {
          background: parsed.background,
          surface: parsed.surface,
          ink: parsed.ink,
          accent: parsed.accent,
        },
      }
    }
  } catch {
    return { ...defaultThemeChoice, colors: { ...defaultThemeChoice.colors } }
  }

  return { ...defaultThemeChoice, colors: { ...defaultThemeChoice.colors } }
}

export function saveTheme(choice) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(themeStorageKey, JSON.stringify(choice))
}
