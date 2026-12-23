/**
 * iOS shows a launch screen only from an image of the exact size of the
 * screen: one per iPhone and per theme, drawn by `scripts/icons.mjs`.
 * Android draws its own from the manifest.
 */
const IPHONES = [
  { width: 375, height: 667, ratio: 2 }, // SE
  { width: 414, height: 896, ratio: 2 }, // XR, 11
  { width: 414, height: 896, ratio: 3 }, // 11 Pro Max
  { width: 375, height: 812, ratio: 3 }, // X, 11 Pro, 12 mini, 13 mini
  { width: 390, height: 844, ratio: 3 }, // 12 to 14, 16e
  { width: 428, height: 926, ratio: 3 }, // 12 to 13 Pro Max, 14 Plus
  { width: 393, height: 852, ratio: 3 }, // 14 Pro, 15, 16
  { width: 430, height: 932, ratio: 3 }, // 14 Pro Max, 15 Plus, 16 Plus
  { width: 402, height: 874, ratio: 3 }, // 16 Pro, 17
  { width: 420, height: 912, ratio: 3 }, // Air
  { width: 440, height: 956, ratio: 3 }, // 16 Pro Max, 17 Pro Max
]

const THEMES = ['light', 'dark'] as const

export const startupImages = IPHONES.flatMap(({ width, height, ratio }) =>
  THEMES.map((theme) => ({
    file: `${width * ratio}x${height * ratio}-${theme}.png`,
    width: width * ratio,
    height: height * ratio,
    theme,
    media: [
      `(prefers-color-scheme: ${theme})`,
      `(device-width: ${width}px)`,
      `(device-height: ${height}px)`,
      `(-webkit-device-pixel-ratio: ${ratio})`,
      '(orientation: portrait)',
    ].join(' and '),
  })),
)
