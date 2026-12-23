import { toHex } from './color.ts'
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
export { TOUCH_TARGET, corner, space, typeScale } from './scale.ts'
