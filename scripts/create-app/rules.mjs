// What turns the template into a new app. Pure: takes the files' content,
// gives the new content; `scripts/create-app.mjs` reads and writes them.
//
// An app runs the version of this file of each commit it updates from and to
// (`files/template-update.mjs`), so it stays one file without other imports
// than Node's, and `buildApp(files, describeApp(answers), commit)` keeps working.
import { posix } from 'node:path'

/** The one place that still names the template, so an app can follow it. */
export const ORIGIN_FILE = '.template.json'
export const TEMPLATE = 'https://github.com/GregoireBDN/Temply'

const NAME_MAX = 30 // App Store Connect's limit
const NAME = /^\p{L}[\p{L}\p{N} ’-]*$/u
const APP_ID = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/
const PLATFORMS = ['web', 'web+mobile']

/** « Mes Dépenses » → `mes-depenses`. */
export function slugify(name) {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * The names of the new app, or an error to show the person.
 * @param {{ name: string, appId?: string, platforms?: string }} answers
 */
export function describeApp({ name, appId, platforms = 'web+mobile' }) {
  const label = name.trim().replaceAll("'", '’')
  const slug = slugify(label)
  if (!NAME.test(label) || label.length > NAME_MAX || !/^[a-z]/.test(slug))
    throw new Error(
      `Nom refusé : ${NAME_MAX} caractères au plus, lettres, chiffres, espaces et tirets, en commençant par une lettre.`,
    )
  if (slug.includes('temply'))
    throw new Error('Nom refusé : choisissez un autre nom que le template.')
  const id = appId?.trim() || `com.example.${slug.replaceAll('-', '')}`
  if (!APP_ID.test(id))
    throw new Error(
      'Identifiant refusé : minuscules et chiffres séparés par des points, comme com.monnom.monapp.',
    )
  if (!PLATFORMS.includes(platforms))
    throw new Error(`Plateformes : ${PLATFORMS.join(' ou ')}.`)
  return {
    name: label,
    slug,
    database: slug.replaceAll('-', '_'),
    appId: id,
    mobile: platforms.includes('mobile'),
  }
}

/** Replaces every name of the template by the app's. */
export function rename(text, app) {
  return text
    .replaceAll('com.gregoirebdn.temply', app.appId)
    .replaceAll('noreply@temply.app', 'noreply@example.com')
    .replace(
      /(5432\/|POSTGRES_DB(?:: |:-)|-d |password\/|`)temply(?![a-z-]|:\/\/)/g,
      `$1${app.database}`,
    )
    .replaceAll('temply_app', `${app.database}_app`)
    .replaceAll('Temply', app.name)
    .replaceAll('temply', app.slug)
}

/** Only the template needs these. */
const TEMPLATE_ONLY = [
  /^scripts\/create-app(\.mjs$|\/)/,
  /^docs\/(create-app|roadmap)\.md$/,
  /^apps\/web\/src\/components\/(landing\/|LandingPage\.test\.tsx$)/,
  /^\.github\/workflows\/create-app\.yml$/,
  // The example app, « Habitudes ».
  /^apps\/api\/src\/habit\//,
  /^apps\/web\/src\/(components\/habits\/|routes\/habits\.tsx$)/,
  /^apps\/mobile\/src\/(app\/\(app\)|components)\/habits\//,
  /^packages\/api-client\/src\/habits(\.test)?\.ts$/,
]
const MOBILE_ONLY = [
  /^apps\/mobile\//,
  /^packages\/ui-native\//,
  /^packages\/config-typescript\/react-native\.json$/,
  /^docs\/mobile\.md$/,
  /^scripts\/mobile-preview\//,
  /^\.github\/workflows\/mobile-preview\.yml$/,
]

/** Written over the template's: the template's own talk about the template. */
const REPLACED = {
  'README.md': 'scripts/create-app/files/README.md',
  'apps/web/src/components/LandingPage.tsx':
    'scripts/create-app/files/LandingPage.tsx',
}

/** Given to the app only: what it needs to follow the template. */
const ADDED = {
  'scripts/template-update.mjs': 'scripts/create-app/files/template-update.mjs',
  '.claude/skills/reprendre-le-template/SKILL.md':
    'scripts/create-app/files/reprendre-le-template.md',
}

const json = (change) => (text) => {
  const value = JSON.parse(text)
  change(value)
  return `${JSON.stringify(value, null, 2)}\n`
}

const withoutLines = (pattern) => (text) =>
  text
    .split('\n')
    .filter((line) => !pattern.test(line))
    .join('\n')

/** Removes a `## ` section of a Markdown text. */
const withoutSection = (title) => (text) => {
  const start = text.indexOf(`\n## ${title}`)
  if (start === -1) throw new Error(`Section introuvable : ${title}`)
  const next = text.indexOf('\n## ', start + 1)
  return text.slice(0, start) + (next === -1 ? '\n' : text.slice(next))
}

/** Removes the blocks that start on a line with the example app in it. */
const withoutBlocks = (start, end) => (text) => {
  let inside = false
  const kept = text.split('\n').filter((line) => {
    if (start.test(line)) inside = true
    const removed = inside
    if (inside && end.test(line)) inside = false
    return !removed
  })
  if (inside) throw new Error(`Fin introuvable après ${start}`)
  return kept.join('\n')
}

const pipe =
  (...edits) =>
  (text) =>
    edits.reduce((result, edit) => edit(result), text)

/**
 * The migrations without the tables of the example app: its own files go, and
 * the later pictures of the schema forget them, or the app's next migration
 * would drop tables it never had. A migration of `habits` does nothing else.
 */
const MIGRATIONS = 'apps/api/drizzle/'
const JOURNAL = `${MIGRATIONS}meta/_journal.json`
const ofExample = ({ tag }) => /_habit/.test(tag)

function withoutExampleMigrations(files) {
  const result = new Map(files)
  const journal = JSON.parse(files.get(JOURNAL).toString())
  const write = (path, value) =>
    result.set(path, Buffer.from(`${JSON.stringify(value, null, 2)}\n`))
  const snapshot = ({ idx }) =>
    `${MIGRATIONS}meta/${String(idx).padStart(4, '0')}_snapshot.json`
  let previous
  for (const entry of journal.entries) {
    if (ofExample(entry)) {
      result.delete(`${MIGRATIONS}${entry.tag}.sql`)
      result.delete(snapshot(entry))
      continue
    }
    const path = snapshot(entry)
    if (!files.has(path)) continue
    const schema = JSON.parse(files.get(path).toString())
    const tables = Object.keys(schema.tables).filter((name) =>
      name.startsWith('public.habit'),
    )
    if (tables.length) {
      for (const name of tables) delete schema.tables[name]
      schema.prevId = previous
      write(path, schema)
    }
    previous = schema.id
  }
  if (journal.entries.some(ofExample))
    write(JOURNAL, {
      ...journal,
      entries: journal.entries.filter((entry) => !ofExample(entry)),
    })
  return result
}

/** The template's site leads to a demo, an app's to the app. */
const signInButton = (text) => {
  if (!text.includes('Essayer la démo'))
    throw new Error('Bouton de la démo introuvable')
  return text.replace('Essayer la démo', 'Se connecter')
}

const EXAMPLE_ICON = 'CalendarCheckIcon'

/** Edits of every app, then those of an app without mobile. */
const EDITS = {
  'package.json': json((pkg) => {
    delete pkg.scripts['create-app']
    pkg.scripts['template:update'] = 'node scripts/template-update.mjs'
    pkg.scripts.test = 'turbo test'
  }),
  'knip.json': json(({ workspaces }) => {
    const root = workspaces['.']
    root.entry = root.entry.filter((entry) => !entry.includes('create-app'))
  }),
  'CLAUDE.md': withoutLines(/create-app/),
  'apps/web/src/components/Header.tsx': signInButton,
  'apps/api/src/database/schema/index.ts': withoutLines(/habit/),
  'apps/api/src/app.module.ts': withoutLines(/habit/i),
  'apps/api/openapi.json': json(({ paths, components }) => {
    for (const part of [paths, components.schemas])
      for (const name of Object.keys(part))
        if (/habit/i.test(name)) delete part[name]
  }),
  'packages/api-client/src/index.ts': withoutLines(/habits/),
  'apps/web/src/lib/routes.ts': withoutLines(/habits/),
  'apps/web/src/components/app-nav/pages.ts': (text) =>
    text
      .replace(/ {2}\{\n {4}to: ROUTES\.habits,[\s\S]*?\n {2}\},\n/, '')
      .replace(/^import \{([^}]*)\} from 'lucide-react'/, (_, names) => {
        const icons = names.match(/\w+/g).filter((n) => n !== EXAMPLE_ICON)
        return `import { ${icons.join(', ')} } from 'lucide-react'`
      }),
  'apps/web/src/routeTree.gen.ts': pipe(
    withoutBlocks(/^const HabitsRoute = /, /^\} as any\)$/),
    withoutBlocks(/^ {4}'\/habits': \{$/, /^ {4}\}$/),
    withoutLines(/habits/i),
  ),
  // The app gets its own Expo project (docs/mobile.md).
  'apps/mobile/app.json': json(({ expo }) => {
    delete expo.extra
  }),
  'apps/mobile/src/app/(app)/_layout.tsx': withoutBlocks(
    /<NativeTabs\.Trigger name="habits">/,
    /<\/NativeTabs\.Trigger>/,
  ),
}
const WEB_ONLY_EDITS = {
  'package.json': json((pkg) => {
    delete pkg.scripts.mobile
    delete pkg.pnpm.overrides.plist
  }),
  'packages/config-typescript/package.json': json((pkg) => {
    delete pkg.exports['./react-native']
  }),
  'knip.json': json((knip) => {
    delete knip.workspaces['apps/mobile']
  }),
  'CLAUDE.md': (text) =>
    withoutLines(/^- `(apps\/mobile|packages\/ui-native)`|^pnpm mobile/)(
      withoutSection('Mobile Architecture (Expo)')(text),
    )
      .replace(', `react-native.json`', '')
      .replace(/, the mobile app with the token of its keychain \(.*?\)/, ''),
}

/** Keeps or drops what stands between `<!-- mobile -->` and `<!-- /mobile -->`. */
const mobileBlocks = (keep) => (text) =>
  text.replace(
    /<!-- mobile -->\n([\s\S]*?)<!-- \/mobile -->\n/g,
    keep ? '$1' : '',
  )

/**
 * The files of the new app.
 * @param {Map<string, Buffer>} files the template's, by path
 * @returns {Map<string, Buffer>}
 */
export function buildApp(files, app, commit) {
  const dropped = app.mobile
    ? TEMPLATE_ONLY
    : [...TEMPLATE_ONLY, ...MOBILE_ONLY]
  const edits = app.mobile ? [EDITS] : [EDITS, WEB_ONLY_EDITS]
  const result = new Map()
  const sources = withoutExampleMigrations(files)
  for (const [path, source] of Object.entries(ADDED))
    result.set(path, Buffer.from(rename(files.get(source).toString(), app)))
  for (const [path, original] of sources) {
    if (dropped.some((pattern) => pattern.test(path))) continue
    const content = files.get(REPLACED[path]) ?? original
    if (content.includes(0)) {
      result.set(path, content) // an image
      continue
    }
    let text = content.toString('utf8')
    if (REPLACED[path]) text = mobileBlocks(app.mobile)(text)
    for (const edit of edits) text = edit[path]?.(text) ?? text
    result.set(rename(path, app), Buffer.from(rename(text, app)))
  }
  const origin = {
    template: TEMPLATE,
    commit,
    rules: 'scripts/create-app/rules.mjs',
    app: {
      name: app.name,
      appId: app.appId,
      platforms: app.mobile ? 'web+mobile' : 'web',
    },
  }
  result.set(ORIGIN_FILE, Buffer.from(`${JSON.stringify(origin, null, 2)}\n`))
  return result
}

/** `apps/api/.env` of the new app: the example, with a secret of its own. */
export function developmentEnv(example, secret) {
  return example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`)
}

/** Whether a folder is the template's own or inside it. */
export function isInside(folder, parent) {
  const path = posix.relative(parent, folder)
  return path === '' || !path.startsWith('..')
}
