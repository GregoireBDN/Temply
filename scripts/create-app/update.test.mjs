// `files/template-update.mjs` on a small template and an app made from it.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(
  new URL('./files/template-update.mjs', import.meta.url),
)
/** Renames `NAME`, as the real rules rename the template. */
const RULES = `
export const describeApp = (answers) => answers
export const buildApp = (files, app) =>
  new Map([...files].filter(([path]) => path !== 'rules.mjs').map(
    ([path, content]) => [path, Buffer.from(String(content).replaceAll('NAME', app.name))]))
`
const LINES = 'one\ntwo\nthree\nfour\nfive\nsix\nseven\n'
const MIGRATION = 'apps/api/drizzle/0000_first.sql'

let folder, template, app

function git(cwd, ...args) {
  const who = ['-c', 'user.name=test', '-c', 'user.email=test@example.com']
  return execFileSync('git', [...who, ...args], {
    cwd,
    encoding: 'utf8',
  }).trim()
}

function write(cwd, files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true })
    writeFileSync(join(cwd, path), content)
  }
}

function commit(cwd, files) {
  write(cwd, files)
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '-qm', Object.keys(files).join(' '))
  return git(cwd, 'rev-parse', 'HEAD')
}

function update(...args) {
  const run = spawnSync('node', ['scripts/template-update.mjs', ...args], {
    cwd: app,
    encoding: 'utf8',
  })
  return { status: run.status, output: run.stdout + run.stderr }
}

const read = (path) => readFileSync(join(app, path), 'utf8')

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'update-test-'))
  template = join(folder, 'template')
  app = join(folder, 'app')
  for (const path of [template, app]) {
    mkdirSync(path)
    git(path, 'init', '-q', '-b', 'main')
  }
  const files = {
    'service.txt': `NAME\n${LINES}`,
    'look.txt': 'blue\n',
    'home.txt': 'hello\n',
    [MIGRATION]: 'create table a;\n',
  }
  const start = commit(template, { ...files, 'rules.mjs': RULES })
  mkdirSync(join(app, 'scripts'))
  copyFileSync(script, join(app, 'scripts/template-update.mjs'))
  const origin = {
    template,
    commit: start,
    rules: 'rules.mjs',
    app: { name: 'Recettes' },
  }
  files['service.txt'] = `Recettes\n${LINES}`
  commit(app, { ...files, '.template.json': JSON.stringify(origin) })
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

it('takes a fix, and keeps the look and the code of the app', () => {
  commit(app, {
    'look.txt': 'paprika\n',
    'service.txt': `Recettes\n${LINES}mine\n`,
  })
  const latest = commit(template, {
    'service.txt': `NAME\n${LINES.replace('two', 'two, fixed for NAME')}`,
  })
  assert.match(update().output, /Nouveautés[\s\S]*service\.txt/)
  assert.equal(git(app, 'status', '--porcelain'), '')

  assert.equal(update('--take').status, 0)
  assert.equal(
    read('service.txt'),
    `Recettes\n${LINES.replace('two', 'two, fixed for Recettes')}mine\n`,
  )
  assert.equal(read('look.txt'), 'paprika\n')
  assert.equal(JSON.parse(read('.template.json')).commit, latest)
})

it('shows a conflict, and leaves what the app removed', () => {
  commit(app, { 'look.txt': 'paprika\n' })
  git(app, 'rm', '-q', 'home.txt')
  git(app, 'commit', '-qm', 'no home')
  commit(template, { 'look.txt': 'violet\n', 'home.txt': 'hi\n' })
  const { status, output } = update('--take')
  assert.equal(status, 0)
  assert.match(output, /À régler[^\n]*\n {2}look\.txt/)
  assert.match(output, /Ignorés[^\n]*\n {2}home\.txt/)
  assert.match(read('look.txt'), /paprika[\s\S]*violet/)
  assert.equal(existsSync(join(app, 'home.txt')), false)
})

it('takes a single commit, then the rest', () => {
  commit(template, { 'look.txt': 'violet\n' })
  const fix = commit(template, { 'service.txt': `NAME\n${LINES}fix\n` })
  const before = read('.template.json')
  assert.equal(update('--only', fix).status, 0)
  assert.equal(read('service.txt'), `Recettes\n${LINES}fix\n`)
  assert.equal(read('look.txt'), 'blue\n')
  assert.equal(read('.template.json'), before)

  git(app, 'commit', '-qam', 'fix')
  assert.doesNotMatch(update('--take').output, /À régler/)
  assert.equal(read('look.txt'), 'violet\n')
})

it('copies migrations only while the app has none of its own', () => {
  const second = 'apps/api/drizzle/0001_second.sql'
  commit(template, { [second]: 'create table b;\n' })
  assert.equal(update('--take').status, 0)
  assert.equal(read(second), 'create table b;\n')

  git(app, 'reset', '-q', '--hard')
  commit(app, { 'apps/api/drizzle/0001_own.sql': 'create table c;\n' })
  assert.match(
    update('--take').output,
    /Migrations à refaire[^\n]*\n {2}.*0001_second/,
  )
  assert.equal(existsSync(join(app, second)), false)
})

it('refuses to mix with changes not committed', () => {
  commit(template, { 'look.txt': 'violet\n' })
  write(app, { 'look.txt': 'paprika\n' })
  const { status, output } = update('--take')
  assert.equal(status, 1)
  assert.match(output, /Commitez d’abord/)
  assert.equal(read('look.txt'), 'paprika\n')
})
