#!/usr/bin/env node
// Creates a new app from this template, beside it. The guide is
// docs/create-app.md.
//
//   pnpm create-app                    asks what it needs
//   pnpm create-app "Mon App" --platforms web+mobile --id com.moi.monapp
//   --dir <folder>                     instead of ../<app>
//
// Only what is committed in the template is copied. What to change and how is
// in scripts/create-app/rules.mjs.
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import {
  buildApp,
  describeApp,
  developmentEnv,
  isInside,
} from './create-app/rules.mjs'

const SECRET_BYTES = 32
const PRIVATE = 0o600
const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const git = (args, cwd = root) =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

/** Runs a step of the new app, and stops at the first failure. */
function run(title, command, args, cwd) {
  console.log(`\n→ ${title}`)
  const { status, error } = spawnSync(command, args, { cwd, stdio: 'inherit' })
  if (error || status !== 0)
    throw new Error(
      `« ${title} » a échoué. Le dossier ${cwd} est gardé pour regarder.`,
    )
}

function commitAll(message, folder) {
  run('Fichiers', 'git', ['add', '-A'], folder)
  // The pre-commit hook would format the whole template.
  const commit = ['commit', '-q', '--no-verify', '-m', message]
  run(`Commit « ${message} »`, 'git', commit, folder)
}

/** What the command line does not say, asked. */
async function askMissing({ name, id, platforms }) {
  if (name && (platforms || !process.stdin.isTTY))
    return { name, appId: id, platforms }
  if (!process.stdin.isTTY)
    throw new Error('Donnez un nom : pnpm create-app "Mon App"')
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  })
  try {
    const asked = name ?? (await prompt.question('Nom de l’app : '))
    const suggested = describeApp({ name: asked }).appId
    const mobile =
      platforms ??
      ((await prompt.question('Avec une app iPhone et Android ? (O/n) '))
        .trim()
        .toLowerCase()
        .startsWith('n')
        ? 'web'
        : 'web+mobile')
    const appId =
      id ??
      (mobile === 'web'
        ? undefined
        : await prompt.question(`Identifiant sur les stores (${suggested}) : `))
    return { name: asked, appId, platforms: mobile }
  } finally {
    prompt.close()
  }
}

/** The committed files of the template, by path. */
function templateFiles(commit) {
  const paths = git(['ls-tree', '-r', '-z', '--name-only', commit])
    .split('\0')
    .filter(Boolean)
  return new Map(
    paths.map((path) => [
      path,
      execFileSync('git', ['cat-file', 'blob', `${commit}:${path}`], {
        cwd: root,
        maxBuffer: Infinity,
      }),
    ]),
  )
}

function writeFiles(files, folder) {
  for (const [path, content] of files) {
    const target = join(folder, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      id: { type: 'string' },
      platforms: { type: 'string' },
      dir: { type: 'string' },
    },
  })
  const app = describeApp(await askMissing({ name: positionals[0], ...values }))
  const folder = resolve(values.dir ?? join(root, '..', app.slug))
  if (isInside(folder, root))
    throw new Error('Choisissez un dossier en dehors du template.')
  if (existsSync(folder) && readdirSync(folder).length > 0)
    throw new Error(`Le dossier ${folder} existe déjà et n’est pas vide.`)
  if (git(['status', '--porcelain']))
    console.log('Vos changements non commités du template ne sont pas copiés.')

  const commit = git(['rev-parse', 'HEAD'])
  console.log(`Création de ${app.name} dans ${folder}`)
  writeFiles(buildApp(templateFiles(commit), app, commit), folder)
  const example = readFileSync(join(folder, 'apps/api/.env.example'), 'utf8')
  const secret = randomBytes(SECRET_BYTES).toString('hex')
  writeFileSync(
    join(folder, 'apps/api/.env'),
    developmentEnv(example, secret),
    { mode: PRIVATE },
  )

  run('Dépôt git', 'git', ['init', '-q', '-b', 'main'], folder)
  const install = ['install', '--no-frozen-lockfile', '--prefer-offline']
  run('Librairies', 'pnpm', install, folder)
  run('Client de l’API', 'pnpm', ['generate'], folder)
  run('Couleurs', 'pnpm', ['tokens'], folder)
  commitAll('feat: crée l’app depuis le template', folder)
  // The clean code check starts from this app's figures, not the template's.
  run('Contrôle du code', 'pnpm', ['arch:report', '--baseline'], folder)
  commitAll('refacto: mesure le code de départ', folder)

  console.log(`
${app.name} est prête dans ${folder}.

  cd ${folder}
  docker compose up -d
  pnpm db:migrate
  pnpm dev${app.mobile ? '\n  pnpm mobile        # dans un autre terminal, pour l’iPhone' : ''}

Ensuite, le design : lisez docs/redesign.md.`)
}

main().catch((error) => {
  console.error(`\n${error.message}`)
  process.exitCode = 1
})
