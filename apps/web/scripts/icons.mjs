// Draws the icons and the launch screens of the installed app from
// `public/logo.svg` and the palette. Run it when either changes:
//
//   pnpm --filter @temply/web icons
import { mkdir, readFile, rm } from 'node:fs/promises'
import { colors } from '@temply/tokens'
import { chromium } from '@playwright/test'
import { startupImages } from '../src/lib/pwa/startup-images.ts'

const publicDir = new URL('../public/', import.meta.url)
const logo = await readFile(new URL('logo.svg', publicDir), 'base64')

/** Share of the image the logo takes. */
const ICON_SCALE = 0.72
const MASKABLE_SCALE = 0.56 // Android cuts a circle of 80 %
const SPLASH_SCALE = 0.3
/** Corner of an icon shown as it is, as a share of its side. */
const CORNER = 0.22

const icons = [
  { file: 'icons/icon-192.png', size: 192, scale: ICON_SCALE, corner: CORNER },
  { file: 'icons/icon-512.png', size: 512, scale: ICON_SCALE, corner: CORNER },
  { file: 'icons/icon-maskable-512.png', size: 512, scale: MASKABLE_SCALE },
  { file: 'icons/apple-touch-icon.png', size: 180, scale: ICON_SCALE },
].map(({ size, ...icon }) => ({
  ...icon,
  width: size,
  height: size,
  background: colors.light.card,
}))

const splashes = startupImages.map(({ file, width, height, theme }) => ({
  file: `splash/${file}`,
  width,
  height,
  scale: SPLASH_SCALE,
  background: colors[theme].background,
}))

for (const folder of ['icons/', 'splash/']) {
  await rm(new URL(folder, publicDir), { recursive: true, force: true })
  await mkdir(new URL(folder, publicDir))
}
const browser = await chromium.launch()
const page = await browser.newPage()
for (const image of [...icons, ...splashes]) {
  const { file, width, height, scale, background, corner = 0 } = image
  await page.setViewportSize({ width, height })
  await page.setContent(`
    <body style="margin:0;height:100vh;display:grid;place-items:center;
      background:${background};border-radius:${width * corner}px">
      <img src="data:image/svg+xml;base64,${logo}" width="${width * scale}">
    </body>
    <style>html { background: transparent }</style>`)
  await page.locator('img').evaluate((img) => img.decode())
  await page.screenshot({
    path: new URL(file, publicDir).pathname,
    omitBackground: true,
  })
}
await browser.close()
console.log(`${icons.length} icons and ${splashes.length} launch screens.`)
