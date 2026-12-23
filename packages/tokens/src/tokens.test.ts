import { describe, expect, it } from 'vitest'
import { contrast, toHex } from './color.ts'
import { colors } from './index.ts'
import { palettes } from './palette.ts'
import type { ColorName } from './palette.ts'

describe('toHex', () => {
  it.each([
    [{ l: 1, c: 0, h: 0 }, '#ffffff'],
    [{ l: 0, c: 0, h: 0 }, '#000000'],
    [{ l: 0.62796, c: 0.25768, h: 29.234 }, '#ff0000'],
    [{ l: 0.45201, c: 0.31321, h: 264.052 }, '#0000ff'],
    [{ l: 1, c: 0, h: 0, alpha: 0.5 }, '#ffffff80'],
  ])('converts %o', (color, hex) => {
    expect(toHex(color)).toBe(hex)
  })
})

it('gives the mobile app the same names as the web, in camelCase', () => {
  expect(colors.light.primaryForeground).toBe(
    toHex(palettes.light['primary-foreground']),
  )
  expect(Object.keys(colors.dark)).toEqual(Object.keys(colors.light))
})

/** WCAG AA: 4.5 for text, 3 for large or bold labels such as buttons. */
const PAIRS: [ColorName, ColorName, number][] = [
  ['foreground', 'background', 4.5],
  ['card-foreground', 'card', 4.5],
  ['muted-foreground', 'background', 4.5],
  ['muted-foreground', 'card', 4.5],
  ['muted-foreground', 'muted', 4.5],
  ['secondary-foreground', 'secondary', 4.5],
  ['accent-foreground', 'accent', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['success-foreground', 'success', 4.5],
  ['warning-foreground', 'warning', 4.5],
  ['info-foreground', 'info', 4.5],
  ['destructive-foreground', 'destructive', 3],
  ['primary', 'background', 3],
]

describe.each(['light', 'dark'] as const)('contrast in %s', (scheme) => {
  it.each(PAIRS)('%s on %s is at least %d', (text, surface, minimum) => {
    const palette = palettes[scheme]
    expect(contrast(palette[text], palette[surface])).toBeGreaterThanOrEqual(
      minimum,
    )
  })
})
