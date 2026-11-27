// Markup color system — favorites, the Grid sheet layout (mirrors the iPadOS
// color picker), and HSV/RGB conversions for Spectrum & Sliders tabs.

// Palette favourites sampled from the system Markup palette (iPadOS 26)
export const FAVORITES = ['#000000', '#167EFA', '#50D667', '#FED030', '#FF4438']

export const GRAY_ROW = [
  '#FFFFFF', '#E3E3E3', '#C7C7C7', '#ABABAB', '#8E8E8E',
  '#707070', '#545454', '#383838', '#1C1C1C', '#000000',
]

// Column hues arranged like the Markup grid (cool → warm → green)
const HUES = [190, 211, 234, 262, 288, 315, 341, 14, 40, 100]

interface RowSpec { s: number; l: number }
const ROWS: RowSpec[] = [
  { s: 96, l: 34 },
  { s: 96, l: 44 },
  { s: 95, l: 54 },
  { s: 93, l: 63 },
  { s: 90, l: 72 },
  { s: 85, l: 81 },
  { s: 80, l: 88 },
  { s: 70, l: 94 },
]

/** Full Grid tab matrix: grayscale top row, then hue rows lightening downward. */
export function gridColors(): string[][] {
  const rows: string[][] = [GRAY_ROW]
  for (const r of ROWS) {
    rows.push(HUES.map(h => hslToHex(h, r.s, r.l)))
  }
  return rows
}

export function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const to = (v: number) => Math.round(255 * v).toString(16).padStart(2, '0')
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '')
  const v = parseInt(m.length === 3 ? m.split('').map(c => c + c).join('') : m, 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.round(v).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const [r0, g0, b0] = hexToRgb(hex).map(v => v / 255) as [number, number, number]
  const max = Math.max(r0, g0, b0), min = Math.min(r0, g0, b0)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r0) h = ((g0 - b0) / d) % 6
    else if (max === g0) h = (b0 - r0) / d + 2
    else h = (r0 - g0) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s
  const hp = h / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r = 0, g = 0, b = 0
  if (hp < 1) { r = c; g = x } else if (hp < 2) { r = x; g = c } else if (hp < 3) { g = c; b = x } else if (hp < 4) { g = x; b = c } else if (hp < 5) { r = x; b = c } else { r = c; b = x }
  const m = v - c
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}

/** Checkerboard CSS background used by opacity tracks (as on iPad). */
export const CHECKER_CSS =
  'repeating-conic-gradient(#c9c9cf 0% 25%, #ececf0 0% 50%) 0 0 / 10px 10px'
