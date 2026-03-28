/** Normalize to 6-char hex without # */
function stripHash(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase().slice(0, 6)
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = stripHash(hex)
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  const d = max - min
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      default:
        h = ((r - g) / d + 4) / 6
        break
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hueFromHex(hex: string): number | null {
  try {
    const { r, g, b } = hexToRgb(hex)
    return rgbToHsl(r, g, b).h
  } catch {
    return null
  }
}

export function findDistinctHue(existingColors: string[]): number {
  const hues = existingColors.map(stripHash).map(hueFromHex).filter((h): h is number => h != null)
  let best = 200
  let bestScore = -1
  for (let h = 20; h <= 320; h += 10) {
    const score =
      hues.length === 0
        ? 360
        : Math.min(
            ...hues.map((eh) => {
              const d = Math.abs(h - eh)
              return Math.min(d, 360 - d)
            }),
          )
    if (score > bestScore) {
      bestScore = score
      best = h
    }
  }
  return best
}

export function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100
  const light = l / 100
  const c = (1 - Math.abs(2 * light - 1)) * sat
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = light - c / 2
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) {
    r = c
    g = x
  } else if (h < 120) {
    r = x
    g = c
  } else if (h < 180) {
    g = c
    b = x
  } else if (h < 240) {
    g = x
    b = c
  } else if (h < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }
  const to = (n: number) =>
    Math.round(Math.min(255, Math.max(0, (n + m) * 255)))
      .toString(16)
      .padStart(2, '0')
  return `${to(r)}${to(g)}${to(b)}`.toUpperCase()
}

export function generateCategoryColor(existingColors: string[]): {
  color_hex: string
  border_hex: string
} {
  const hue = findDistinctHue(existingColors)
  return {
    color_hex: hslToHex(hue, 40, 58),
    border_hex: hslToHex(hue, 40, 35),
  }
}
