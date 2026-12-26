import { describe, expect, it } from 'vitest'
import { contrast, mix, toHex } from './color.ts'
import { withDesignTokens } from './design-md.ts'
import { bandColors, colors } from './index.ts'
import { withLogoColors } from './logo.ts'
import { emailTokens, withSplashColor } from './outside.ts'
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

describe('mix', () => {
  const [blue, paper] = [palettes.light.primary, palettes.light.background]

  it('goes from one colour to the other', () => {
    expect(toHex(mix(blue, paper, 1))).toBe(toHex(blue))
    expect(toHex(mix(blue, paper, 0))).toBe(toHex(paper))
  })

  it('takes the short way between two hues', () => {
    const red = { l: 0.5, c: 0.1, h: 340 }
    const orange = { l: 0.7, c: 0.1, h: 40 }
    expect(mix(red, orange, 0.5)).toMatchObject({ l: 0.6, h: 10 })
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

describe.each(['light', 'dark'] as const)('sign-in bands in %s', (scheme) => {
  it.each(['middle', 'back'] as const)('reads well on %s', (band) => {
    const palette = palettes[scheme]
    expect(
      contrast(palette.foreground, bandColors(palette)[band]),
    ).toBeGreaterThanOrEqual(4.5)
  })
})

describe('withDesignTokens', () => {
  const prose = '\n# Design\n\nText.\n\n---\n\nMore.\n'
  const document = withDesignTokens(prose.slice(1))

  it('puts the values first and keeps the prose', () => {
    expect(document).toContain(`primary: '${toHex(palettes.light.primary)}'`)
    expect(document.endsWith(prose)).toBe(true)
  })

  it('replaces only the values, and changes nothing when up to date', () => {
    const old = document.replace(/#[\da-f]{6}/g, '#123456')
    expect(withDesignTokens(old)).toBe(document)
    expect(withDesignTokens(document)).toBe(document)
  })
})

it('gives the emails the colours of the light theme', () => {
  const { primary, background } = palettes.light
  expect(emailTokens()).toContain(`primary: '${toHex(primary)}'`)
  expect(emailTokens()).toContain(`background: '${toHex(background)}'`)
})

it('changes only the splash screen of app.json', () => {
  const appJson = (color: string) =>
    `{ "adaptiveIcon": { "backgroundColor": "#111111" },
      "plugins": [["expo-splash-screen", { "backgroundColor": "${color}" }]] }`
  expect(withSplashColor(appJson('#000000'))).toBe(
    appJson(toHex(palettes.light.primary)),
  )
})

describe('withLogoColors', () => {
  const svg = '<svg><style>:root { --old: 1 }</style><path/></svg>'

  it.each(['light', 'dark'] as const)('takes the %s palette', (scheme) => {
    const { primary, 'primary-foreground': front } = palettes[scheme]
    const logo = withLogoColors(svg, scheme)
    expect(logo).toContain(`--background: ${toHex(primary)}`)
    expect(logo).toContain(`--front: ${toHex(front)}`)
    expect(logo).not.toContain('--old')
  })

  it('leaves alone a logo that has its own colours', () => {
    const own = '<svg><path fill="#123456"/></svg>'
    expect(withLogoColors(own, 'dark')).toBe(own)
  })
})
