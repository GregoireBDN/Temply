// Writes what follows from the tokens: the web's theme and the values of
// DESIGN.md. `--check` only compares (lint).
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { themeCss } from './css.ts'
import { withDesignTokens } from './design-md.ts'

const root = new URL('../../../', import.meta.url)
const files = {
  'packages/ui/src/tokens.css': themeCss,
  'DESIGN.md': withDesignTokens,
}

for (const [name, update] of Object.entries(files)) {
  const path = fileURLToPath(new URL(name, root))
  const current = readFileSync(path, 'utf8')
  const expected = update(current)
  if (current === expected) continue
  if (process.argv.includes('--check')) {
    console.error(`${name} is out of date: run \`pnpm tokens\`.`)
    process.exitCode = 1
  } else {
    writeFileSync(path, expected)
  }
}
