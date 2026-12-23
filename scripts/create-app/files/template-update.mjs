#!/usr/bin/env node
// Brings what changed in the template since this app was created, without
// losing what the app changed. The method is in the skill
// `reprendre-le-template`.
//
//   pnpm template:update                 lists the news, changes nothing
//   pnpm template:update --take          takes them all
//   pnpm template:update --only <commit> takes a single one
//   --from <address or folder>           instead of the address in .template.json
//
// The template is rebuilt under this app's names twice, before and after its
// changes, and git merges the difference here: a line changed on both sides
// is a conflict to settle, never a silent loss. Nothing is committed.
import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const ORIGIN_FILE = '.template.json'
const MIGRATIONS = 'apps/api/drizzle'
/** Rewritten by a command in each app: merging them only makes conflicts. */
const GENERATED = [
  'apps/api/openapi.json',
  'apps/api/src/email/tokens.ts',
  'arch-baseline.json',
  'packages/ui/src/font.css',
  'packages/ui/src/tokens.css',
]
const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const git = (args, options) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: Infinity,
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  })
const line = (...args) => git(args).trim()
const lines = (...args) =>
  line(...args)
    .split('\n')
    .filter(Boolean)
const succeeds = (...args) =>
  spawnSync('git', args, { cwd: root, stdio: 'ignore' }).status === 0

function readOrigin() {
  const origin = JSON.parse(readFileSync(join(root, ORIGIN_FILE), 'utf8'))
  if (!origin.app || !origin.rules)
    throw new Error(
      `${ORIGIN_FILE} ne dit pas comment l’app a été créée : son guide, dans le template, dit quoi y ajouter.`,
    )
  return origin
}

/** The template's last commit, its history now readable from this repository. */
function fetchTemplate(address, known) {
  try {
    git(['fetch', '--quiet', '--no-tags', address, 'main'])
  } catch (error) {
    throw new Error(`Le template ne se lit pas : ${error.stderr.trim()}`)
  }
  const latest = line('rev-parse', 'FETCH_HEAD')
  if (!succeeds('cat-file', '-e', `${known}^{commit}`))
    throw new Error(
      `La version de départ ${known} n’est pas dans l’historique du template.`,
    )
  return latest
}

/** The files the template gives this app at a commit, by path. */
async function buildAt(commit, origin, folder) {
  const copy = join(folder, commit)
  const env = { ...process.env, GIT_INDEX_FILE: `${copy}.index` }
  git(['read-tree', commit], { env })
  git(['checkout-index', '--all', `--prefix=${copy}/`], { env })
  const files = new Map(
    git(['ls-files', '-z'], { env })
      .split('\0')
      .filter(Boolean)
      .map((path) => [path, readFileSync(join(copy, path))]),
  )
  const rules = join(folder, `${commit}.mjs`)
  writeFileSync(rules, files.get(origin.rules))
  const { buildApp, describeApp } = await import(pathToFileURL(rules).href)
  return buildApp(files, describeApp(origin.app), commit)
}

/** Saves files as a git tree, without touching the app's own. */
function saveTree(files, folder) {
  for (const [path, content] of files) {
    const target = join(folder, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  const env = {
    ...process.env,
    GIT_DIR: line('rev-parse', '--absolute-git-dir'),
    GIT_WORK_TREE: folder,
    GIT_INDEX_FILE: `${folder}.index`,
  }
  git(['add', '--all', '--force', '.'], { env, cwd: folder })
  return git(['write-tree'], { env, cwd: folder }).trim()
}

function commitTree(tree, ...parents) {
  const who = { NAME: 'template', EMAIL: 'template@localhost' }
  const env = { ...process.env }
  for (const [key, value] of Object.entries(who))
    for (const role of ['AUTHOR', 'COMMITTER'])
      env[`GIT_${role}_${key}`] = value
  const args = parents.flatMap((parent) => ['-p', parent])
  return git(['commit-tree', tree, ...args, '-m', 'template'], { env }).trim()
}

/**
 * Two commits of the template under this app's names: before and after.
 * Migrations are left out once the app has its own, because two histories of
 * migrations do not merge.
 */
async function buildUpdate(from, to, origin) {
  const work = mkdtempSync(join(tmpdir(), 'template-'))
  try {
    const [before, after] = [
      await buildAt(from, origin, work),
      await buildAt(to, origin, work),
    ]
    for (const files of [before, after])
      for (const path of [ORIGIN_FILE, ...GENERATED]) files.delete(path)
    const own = saveTree(before, join(work, 'before'))
    const here = `HEAD:${MIGRATIONS}`
    const sameMigrations =
      succeeds('cat-file', '-e', here) &&
      line('rev-parse', here) === line('rev-parse', `${own}:${MIGRATIONS}`)
    const migrations = [...after.keys()].filter(
      (path) => path.startsWith(`${MIGRATIONS}/`) && !before.has(path),
    )
    if (!sameMigrations)
      for (const files of [before, after])
        for (const path of files.keys())
          if (path.startsWith(`${MIGRATIONS}/`)) files.delete(path)
    const base = commitTree(saveTree(before, join(work, 'base')))
    const next = commitTree(saveTree(after, join(work, 'next')), base)
    return { base, next, toRewrite: sameMigrations ? [] : migrations }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

/** Merges the update in the working tree; gives what is left to settle. */
function merge(next) {
  const { status, stderr } = spawnSync(
    'git',
    ['cherry-pick', '--no-commit', next],
    { cwd: root, encoding: 'utf8' },
  )
  const conflicts = lines('diff', '--name-only', '--diff-filter=U')
  if (status !== 0 && conflicts.length === 0) throw new Error(stderr.trim())
  // A file this app removed stays removed.
  const removed = conflicts.filter(
    (path) => !succeeds('cat-file', '-e', `HEAD:${path}`),
  )
  for (const path of removed) git(['rm', '--quiet', '--force', '--', path])
  return {
    conflicts: conflicts.filter((path) => !removed.includes(path)),
    removed,
  }
}

const list = (title, items) => {
  if (items.length > 0)
    console.log(`\n${title}\n${items.map((item) => `  ${item}`).join('\n')}`)
}

function showNews(origin, latest) {
  const range = `${origin.commit}..${latest}`
  const news = lines('log', '--reverse', '--format=%h %cs %s', range)
  if (news.length === 0)
    return console.log('L’app est à jour avec le template.')
  list(`Nouveautés du template (${news.length}) :`, news)
  console.log(`
Tout reprendre :     pnpm template:update --take
Une seule :          pnpm template:update --only <commit>
Voir un changement : git show <commit>`)
}

async function take(origin, from, to) {
  if (line('status', '--porcelain'))
    throw new Error(
      'Commitez d’abord vos changements : ils doivent pouvoir être retrouvés.',
    )
  const { base, next, toRewrite } = await buildUpdate(from, to, origin)
  const nothing = succeeds('diff', '--quiet', base, next)
  const { conflicts, removed } = nothing
    ? { conflicts: [], removed: [] }
    : merge(next)
  if (nothing) console.log('Aucun fichier de cette app ne change.')
  list('Repris :', lines('diff', '--shortstat', 'HEAD'))
  list('Ignorés, car supprimés dans cette app :', removed)
  list('À régler, changés des deux côtés :', conflicts)
  list('Migrations à refaire ici, car l’app a les siennes :', toRewrite)
  console.log(`
Rien n’est commité. Ensuite :
  pnpm install && pnpm generate && pnpm tokens
  pnpm lint && pnpm check-types && pnpm test
Tout annuler : git reset --hard`)
}

async function main() {
  const { values } = parseArgs({
    options: {
      take: { type: 'boolean' },
      only: { type: 'string' },
      from: { type: 'string' },
    },
  })
  const origin = readOrigin()
  const latest = fetchTemplate(values.from ?? origin.template, origin.commit)
  if (values.only) {
    const commit = line('rev-parse', '--verify', `${values.only}^{commit}`)
    if (!succeeds('merge-base', '--is-ancestor', commit, latest))
      throw new Error(`${values.only} n’est pas un commit du template.`)
    return take(origin, line('rev-parse', `${commit}^`), commit)
  }
  if (!values.take) return showNews(origin, latest)
  await take(origin, origin.commit, latest)
  const updated = { ...origin, commit: latest }
  writeFileSync(
    join(root, ORIGIN_FILE),
    `${JSON.stringify(updated, null, 2)}\n`,
  )
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
