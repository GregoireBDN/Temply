import { mix, toHex } from './color.ts'
import { palettes } from './palette.ts'
import type { ColorName, Palette } from './palette.ts'

export { radius } from './palette.ts'
export type { ColorName } from './palette.ts'

type CamelCase<S extends string> = S extends `${infer A}-${infer B}`
  ? `${A}${Capitalize<CamelCase<B>>}`
  : S

/** The theme of the mobile app: `primaryForeground: '#fafafa'`… */
export type NativeColors = Record<CamelCase<ColorName>, string>

function nativeColors(palette: Palette): NativeColors {
  return Object.fromEntries(
    Object.entries(palette).map(([name, color]) => [
      name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
      toHex(color),
    ]),
  ) as NativeColors
}

export const colors = {
  light: nativeColors(palettes.light),
  dark: nativeColors(palettes.dark),
}
const MIDDLE = 0.5
const BACK = 0.22

/** The bands of the sign-in screens, like the three copies of the logo. */
export function bandColors({ primary, background }: Palette) {
  return {
    front: primary,
    middle: mix(primary, background, MIDDLE),
    back: mix(primary, background, BACK),
  }
}

function nativeBands(palette: Palette) {
  const { front, middle, back } = bandColors(palette)
  const lightText = palette['primary-foreground'].l > 0.5
  return {
    front: toHex(front),
    middle: toHex(middle),
    back: toHex(back),
    /** The clock and the battery, when they stand on the front band. */
    statusBar: lightText ? ('light' as const) : ('dark' as const),
  }
}

export type NativeBands = ReturnType<typeof nativeBands>

export const bands = {
  light: nativeBands(palettes.light),
  dark: nativeBands(palettes.dark),
}
export { TOUCH_TARGET, corner, space, typeScale } from './scale.ts'
