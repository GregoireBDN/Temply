import { radius } from './palette.ts'

/** Distances between things in the mobile app, in points. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 } as const

const CARD_CORNER = 1.5

/** Corners in the mobile app; both follow the palette's `radius`. */
export const corner = { control: radius, card: radius * CARD_CORNER } as const

/** The smallest height a finger hits without missing (Apple: 44 points). */
export const TOUCH_TARGET = 44

/** Text styles of the mobile app: they grow with the user's text size. */
export const typeScale = {
  figure: { fontSize: 48, lineHeight: 54, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const
