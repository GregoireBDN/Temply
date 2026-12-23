import { shift } from './color.ts'
import type { Oklch } from './color.ts'

/**
 * THE file to edit to give an app its own look: the web (`@temply/ui`) and the
 * mobile app (`@temply/ui-native`) both read it. After a change, run
 * `pnpm tokens` to rewrite the web's CSS.
 *
 * Colours are OKLCH: `l` lightness (0 to 1), `c` intensity, `h` hue (degrees).
 * Most of a theme follows from `background`, `foreground` and `primary`.
 */

const white: Oklch = { l: 0.98, c: 0, h: 0 }

function light() {
  const background = { l: 0.975, c: 0.007, h: 260 } // off-white, blue tint
  const foreground = { l: 0.22, c: 0.025, h: 55 } // warm dark brown
  const primary = { l: 0.54, c: 0.2, h: 264 } // royal blue
  const accent = { l: 0.93, c: 0.05, h: 270 } // soft periwinkle
  const accentForeground = { l: 0.22, c: 0.04, h: 265 }
  const success = { l: 0.83329, c: 0.20139, h: 140.499 }
  const warning = { l: 0.80994, c: 0.11089, h: 76.078 }
  const info = { l: 0.78547, c: 0.13421, h: 218.12 }
  const card = shift(background, { l: 0.02 })
  const border = shift(background, { l: -0.085 })
  return {
    background,
    foreground,
    primary,
    'primary-foreground': white,
    secondary: shift(background, { l: -0.06 }),
    'secondary-foreground': { l: 0.3, c: 0.03, h: 260 },
    card,
    'card-foreground': foreground,
    popover: card,
    'popover-foreground': foreground,
    muted: shift(background, { l: -0.035 }),
    'muted-foreground': shift(foreground, { l: 0.3 }),
    accent,
    'accent-foreground': accentForeground,
    destructive: { l: 0.61892, c: 0.16585, h: 18.437 }, // coral red
    'destructive-foreground': white,
    success,
    'success-foreground': shift(success, { l: -0.5, c: 0.08 }),
    warning,
    'warning-foreground': shift(warning, { l: -0.45, c: 0.06 }),
    info,
    'info-foreground': shift(info, { l: -0.48, c: 0.06 }),
    border,
    input: border,
    ring: primary,
    'chart-1': primary,
    'chart-2': { l: 0.72, c: 0.16, h: 213 },
    'chart-3': { l: 0.5, c: 0.22, h: 276 },
    'chart-4': { l: 0.82, c: 0.09, h: 213 },
    'chart-5': { l: 0.4, c: 0.2, h: 265 },
    sidebar: shift(background, { l: -0.005 }),
    'sidebar-foreground': foreground,
    'sidebar-primary': primary,
    'sidebar-primary-foreground': white,
    'sidebar-accent': accent,
    'sidebar-accent-foreground': accentForeground,
    'sidebar-border': border,
    'sidebar-ring': primary,
    'header-bg': { ...background, alpha: 0.8 },
    line: border,
  } satisfies Record<string, Oklch>
}

export type ColorName = keyof ReturnType<typeof light>
export type Palette = Record<ColorName, Oklch>

function dark(): Palette {
  const background = { l: 0.16, c: 0.03, h: 272 } // deep indigo
  const foreground = { l: 0.94, c: 0.018, h: 82 } // warm cream
  const primary = { l: 0.72, c: 0.16, h: 213 } // sky blue
  const success = { l: 0.7, c: 0.15, h: 145 }
  const warning = { l: 0.8, c: 0.16, h: 75 }
  const info = { l: 0.76, c: 0.12, h: 230 }
  const card = shift(background, { l: 0.05 })
  const raised = shift(background, { l: 0.08 })
  const border = { ...foreground, alpha: 0.1 }
  return {
    background,
    foreground,
    primary,
    'primary-foreground': background,
    secondary: raised,
    'secondary-foreground': foreground,
    card,
    'card-foreground': foreground,
    popover: card,
    'popover-foreground': foreground,
    muted: raised,
    'muted-foreground': shift(foreground, { l: -0.26 }),
    accent: raised,
    'accent-foreground': foreground,
    destructive: { l: 0.7, c: 0.19, h: 22 },
    'destructive-foreground': background,
    success,
    'success-foreground': shift(success, { l: -0.5, c: 0.08 }),
    warning,
    'warning-foreground': shift(warning, { l: -0.45, c: 0.06 }),
    info,
    'info-foreground': shift(info, { l: -0.48, c: 0.06 }),
    border,
    input: { ...foreground, alpha: 0.15 },
    ring: primary,
    'chart-1': primary,
    'chart-2': { l: 0.54, c: 0.2, h: 264 },
    'chart-3': { l: 0.5, c: 0.22, h: 276 },
    'chart-4': { l: 0.82, c: 0.09, h: 213 },
    'chart-5': { l: 0.4, c: 0.2, h: 265 },
    sidebar: card,
    'sidebar-foreground': foreground,
    'sidebar-primary': primary,
    'sidebar-primary-foreground': background,
    'sidebar-accent': raised,
    'sidebar-accent-foreground': foreground,
    'sidebar-border': border,
    'sidebar-ring': primary,
    'header-bg': { ...background, alpha: 0.8 },
    line: border,
  }
}

export const palettes = { light: light(), dark: dark() }

/** Corner of a card, in pixels; the other corners follow from it. */
export const radius = 12

/**
 * Fonts of the web app and its emails; the mobile app uses the phone's own.
 * `google` is the `family=` part of a Google Fonts address, one per font to
 * load; empty for a font every device has.
 */
export const font = {
  text: 'Instrument Sans',
  title: 'Instrument Sans',
  google: ['Instrument+Sans:ital,wght@0,400..700;1,400..700'],
  /** OpenType variants of the font, or `normal`. */
  features: "'ss01', 'ss03'",
}
