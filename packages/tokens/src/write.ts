// Writes what follows from the tokens: the web's theme and fonts, the values
// of DESIGN.md, the colours of the emails and of the splash screen. `--check`
// only compares (lint).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fontCss, themeCss } from './css.ts'
import { withDesignTokens } from './design-md.ts'
import { emailTokens, withSplashColor } from './outside.ts'

const root = new URL('../../../', import.meta.url)
const files = {
  'packages/ui/src/tokens.css': themeCss,
  'packages/ui/src/font.css': fontCss,
  'DESIGN.md': withDesignTokens,
  'apps/api/src/email/tokens.ts': emailTokens,
}
const mobile = 'apps/mobile/app.json' // absent from an app without mobile

const targets: [string, (current: string) => string][] = Object.entries(files)
if (existsSync(new URL(mobile, root))) targets.push([mobile, withSplashColor])

for (const [name, update] of targets) {
  const path = fileURLToPath(new URL(name, root))
  const current = existsSync(path) ? readFileSync(path, 'utf8') : ''
  const expected = update(current)
  if (current === expected) continue
  if (process.argv.includes('--check')) {
    console.error(`${name} is out of date: run \`pnpm tokens\`.`)
    process.exitCode = 1
  } else {
    writeFileSync(path, expected)
  }
}
