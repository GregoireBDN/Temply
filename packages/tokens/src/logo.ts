// The logo in the colours of the interface, one file per theme: an image does
// not see the page's CSS variables, so its own are written in it.
import { shift, toHex } from './color.ts'
import { palettes } from './palette.ts'

type Scheme = keyof typeof palettes

/** How far the last copy of the mark stands from `primary`, in lightness. */
const DEPTH = 0.17

function logoColors(scheme: Scheme) {
  const { primary, 'primary-foreground': front } = palettes[scheme]
  const towardsFront = front.l - primary.l
  return {
    background: primary,
    front,
    middle: shift(primary, { l: towardsFront / 2, c: -primary.c / 2 }),
    back: shift(primary, { l: -Math.sign(towardsFront) * DEPTH }),
  }
}

/** `logo.svg` with the colours of a theme; one without `<style>` is kept. */
export function withLogoColors(svg: string, scheme: Scheme): string {
  const variables = Object.entries(logoColors(scheme))
    .map(([name, color]) => `--${name}: ${toHex(color)}`)
    .join('; ')
  return svg.replace(
    /<style>[^<]*<\/style>/,
    `<style>:root { ${variables} }</style>`,
  )
}
