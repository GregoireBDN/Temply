// Draws the icons and the launch screens of the web and mobile apps from the
// two parts of `public/logo.svg` (`#background` and `#mark`), in the colours
// that `pnpm tokens` gives it.
// Run it when either changes:
//
//   pnpm --filter @temply/web icons
//
// CHROMIUM_PATH points to another browser than Playwright's own.
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { colors } from '@temply/tokens'
import { chromium } from '@playwright/test'
import { startupImages } from '../src/lib/pwa/startup-images.ts'

const publicDir = new URL('../public/', import.meta.url)
const mobileDir = new URL('../../mobile/assets/images/', import.meta.url)
const logos = {
  light: await readFile(new URL('logo.svg', publicDir), 'utf8'),
  dark: await readFile(new URL('logo-dark.svg', publicDir), 'utf8'),
}

/** Size of the mark: Android cuts a circle of 80 %, or 61 % in a native app. */
const MASKABLE_SCALE = 0.8
const ADAPTIVE_SCALE = 0.62
/** Share of a launch screen the logo takes. */
const SPLASH_SCALE = 0.3

/** The logo as it is, with its round corners. */
const rounded = ''
/** The background up to the edges: the phone cuts the corners itself. */
const square = '#background { rx: 0 }'
const noBackground = '#background { display: none }'
const noMark = '#mark { display: none }'
const whiteMark = '#mark * { fill: #fff }'
const markScale = (scale) =>
  `#mark { transform: scale(${scale}); transform-origin: 50% 50% }`

const icon = (file, size, css, options) => ({
  file: new URL(file, publicDir),
  width: size,
  height: size,
  css,
  ...options,
})
const mobileIcon = (file, size, css, options) => ({
  ...icon(file, size, css, options),
  file: new URL(file, mobileDir),
})

const icons = [
  icon('icons/icon-192.png', 192, rounded),
  icon('icons/icon-512.png', 512, rounded),
  icon('icons/icon-maskable-512.png', 512, square + markScale(MASKABLE_SCALE), {
    opaque: true,
  }),
  icon('icons/apple-touch-icon.png', 180, square, { opaque: true }),
]

const adaptive = noBackground + markScale(ADAPTIVE_SCALE)
// Absent from an app without mobile.
const mobileIcons = existsSync(mobileDir)
  ? [
      // The App Store refuses an icon with transparency.
      mobileIcon('icon.png', 1024, square, { opaque: true }),
      mobileIcon('icon-dark.png', 1024, square, {
        opaque: true,
        theme: 'dark',
      }),
      mobileIcon('android-icon-background.png', 512, square + noMark),
      mobileIcon('android-icon-foreground.png', 512, adaptive),
      mobileIcon('android-icon-monochrome.png', 512, adaptive + whiteMark),
      mobileIcon('splash-icon.png', 512, noBackground),
    ]
  : []

const splashes = startupImages.map(({ file, width, height, theme }) => ({
  file: new URL(`splash/${file}`, publicDir),
  width,
  height,
  theme,
  css: rounded,
  scale: SPLASH_SCALE,
  color: colors[theme].background,
  opaque: true,
}))

for (const folder of ['icons/', 'splash/']) {
  await rm(new URL(folder, publicDir), { recursive: true, force: true })
  await mkdir(new URL(folder, publicDir))
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
})
const page = await browser.newPage()
for (const image of [...icons, ...mobileIcons, ...splashes]) {
  const { file, width, height, css, opaque, scale = 1 } = image
  await page.setViewportSize({ width, height })
  await page.setContent(`
    <style>
      html { background: ${image.color ?? 'transparent'} }
      body { margin: 0; height: 100vh; display: grid; place-items: center }
      svg { display: block; width: ${width * scale}px; height: auto }
      ${css}
    </style>
    ${logos[image.theme ?? 'light']}`)
  for (const part of ['background', 'mark'])
    if ((await page.locator(`#${part}`).count()) !== 1)
      throw new Error(`logo.svg needs one element with the id "${part}".`)
  await page.screenshot({ path: file.pathname, omitBackground: !opaque })
}
await browser.close()
console.log(
  `${icons.length + mobileIcons.length} icons and ${splashes.length} launch screens.`,
)
