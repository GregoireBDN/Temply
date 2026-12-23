// Writes the web's theme from the palette; `--check` only compares (lint).
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { themeCss } from './css.ts'

const target = fileURLToPath(
  new URL('../../ui/src/tokens.css', import.meta.url),
)

if (!process.argv.includes('--check')) {
  writeFileSync(target, themeCss())
} else if (readFileSync(target, 'utf8') !== themeCss()) {
  console.error('packages/ui/src/tokens.css is out of date: run `pnpm tokens`.')
  process.exit(1)
}
