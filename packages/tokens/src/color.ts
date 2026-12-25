/** A colour in OKLCH: lightness 0 to 1, intensity, hue in degrees. */
export interface Oklch {
  l: number
  c: number
  h: number
  /** 0 to 1; opaque when absent. */
  alpha?: number
}

const CHANNEL_MAX = 255
const PRECISION = 5

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const round = (value: number) => Number(value.toFixed(PRECISION))

/** The same colour, lighter or darker, more or less intense. */
export function shift(color: Oklch, by: { l?: number; c?: number }): Oklch {
  return {
    ...color,
    l: round(color.l + (by.l ?? 0)),
    c: round(color.c + (by.c ?? 0)),
  }
}

/** `share` (0 to 1) of `color` over `base`, like CSS `color-mix(in oklab, …)`. */
export function mix(color: Oklch, base: Oklch, share: number): Oklch {
  const [x, y] = [color, base].map(({ c, h }) => {
    const hue = (h * Math.PI) / 180
    return { a: c * Math.cos(hue), b: c * Math.sin(hue) }
  })
  const between = (top: number, under: number) =>
    top * share + under * (1 - share)
  const a = between(x.a, y.a)
  const b = between(x.b, y.b)
  return {
    l: round(between(color.l, base.l)),
    c: round(Math.hypot(a, b)),
    h: round((Math.atan2(b, a) * 180) / Math.PI),
  }
}

export function toCss({ l, c, h, alpha }: Oklch): string {
  const opacity = alpha === undefined ? '' : ` / ${round(alpha * 100)}%`
  return `oklch(${round(l)} ${round(c)} ${h}${opacity})`
}

/**
 * Linear sRGB, each channel clamped to what a screen shows.
 * Matrices from https://bottosson.github.io/posts/oklab/.
 */
function toLinearRgb({ l, c, h }: Oklch): [number, number, number] {
  const hue = (h * Math.PI) / 180
  const a = c * Math.cos(hue)
  const b = c * Math.sin(hue)
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    clamp(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
    clamp(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
    clamp(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
  ]
}

const gamma = (x: number) =>
  x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055

const hexByte = (value: number) =>
  Math.round(clamp(value) * CHANNEL_MAX)
    .toString(16)
    .padStart(2, '0')

/** `#rrggbb` (or `#rrggbbaa`), the format React Native reads. */
export function toHex(color: Oklch): string {
  const rgb = toLinearRgb(color).map((x) => hexByte(gamma(x)))
  const alpha = color.alpha === undefined ? '' : hexByte(color.alpha)
  return `#${rgb.join('')}${alpha}`
}

/** WCAG contrast ratio of two opaque colours, from 1 to 21. */
export function contrast(a: Oklch, b: Oklch): number {
  const [hi, lo] = [a, b]
    .map((color) => {
      const [r, g, bl] = toLinearRgb(color)
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl
    })
    .sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
