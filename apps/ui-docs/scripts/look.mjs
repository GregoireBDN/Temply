// `pnpm look <name>`: pictures of the story « Allure » with the current
// colours and components, light and dark, phone and computer, in
// `.look/<name>/`. Run it once per direction to compare them.
//
// CHROMIUM_PATH points to another browser than Playwright's own.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const STORY = 'allure-écran-type--screen'
const SCREENS = {
  telephone: { width: 390, height: 844 },
  ordinateur: { width: 1280, height: 800 },
}

const app = fileURLToPath(new URL('..', import.meta.url))
const name = process.argv[2] ?? 'actuelle'
if (!/^[\w-]+$/.test(name)) throw new Error('Nom : lettres, chiffres et tirets')
const pictures = join(app, '../../.look', name)

async function takePictures(url) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  })
  for (const [screen, viewport] of Object.entries(SCREENS))
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
      const query = new URLSearchParams({
        id: STORY,
        viewMode: 'story',
        globals: `theme:${theme}`,
      })
      await page.goto(`${url}iframe.html?${query}`)
      await page.getByRole('main').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const path = join(pictures, `${screen}-${theme}.png`)
      await page.screenshot({ path, fullPage: true })
      console.log(path)
    }
  await browser.close()
}

const outDir = mkdtempSync(join(tmpdir(), 'look-'))
try {
  const build = ['exec', 'storybook', 'build', '--quiet', '-o', outDir]
  const { status } = spawnSync('pnpm', build, {
    cwd: app,
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  if (status !== 0) throw new Error('Storybook ne se construit pas.')
  mkdirSync(pictures, { recursive: true })
  const server = await preview({
    root: app,
    build: { outDir },
    logLevel: 'error',
  })
  await takePictures(server.resolvedUrls.local[0])
  await server.close()
} finally {
  rmSync(outDir, { recursive: true, force: true })
}
