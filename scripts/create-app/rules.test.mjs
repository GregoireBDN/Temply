import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  ORIGIN_FILE,
  buildApp,
  describeApp,
  developmentEnv,
  isInside,
  rename,
} from './rules.mjs'

const root = new URL('../../', import.meta.url)
const template = new Map(
  execFileSync('git', ['ls-files', '-z'], {
    cwd: fileURLToPath(root),
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean)
    .map((path) => [path, readFileSync(new URL(encodeURI(path), root))]),
)

describe('describeApp', () => {
  it('derives every name from the one given', () => {
    assert.deepEqual(describeApp({ name: " L'Été à deux " }), {
      name: 'L’Été à deux',
      slug: 'l-ete-a-deux',
      database: 'l_ete_a_deux',
      appId: 'com.example.leteadeux',
      mobile: true,
    })
  })

  for (const name of ['', '2048', 'a"b', 'x'.repeat(31), 'Temply 2', '日本'])
    it(`refuses the name « ${name} »`, () => {
      assert.throws(() => describeApp({ name }), /Nom refusé/)
    })

  for (const appId of ['monapp', 'com.mon-app', 'com.1app', 'Com.App'])
    it(`refuses the identifier ${appId}`, () => {
      assert.throws(() => describeApp({ name: 'App', appId }), /Identifiant/)
    })

  it('refuses unknown platforms', () => {
    assert.throws(
      () => describeApp({ name: 'App', platforms: 'mobile' }),
      /web ou web\+mobile/,
    )
  })
})

it('gives the database a name PostgreSQL takes without quotes', () => {
  const app = describeApp({ name: 'Mon App' })
  for (const [before, after] of [
    ['@localhost:5432/temply', '@localhost:5432/mon_app'],
    // The scheme of the mobile app is not the database.
    ['`temply://signed-in`', '`mon-app://signed-in`'],
    ['${POSTGRES_DB:-temply}', '${POSTGRES_DB:-mon_app}'],
    ['pg_isready -U user -d temply"', 'pg_isready -U user -d mon_app"'],
    ['GRANT temply_app TO', 'GRANT mon_app_app TO'],
    ['@temply/api', '@mon-app/api'],
  ])
    assert.equal(rename(before, app), after)
})

for (const platforms of ['web', 'web+mobile'])
  describe(`an app for ${platforms}`, () => {
    const app = describeApp({ name: 'Mon App', platforms })
    const files = buildApp(template, app, 'abc123')
    const read = (path) => files.get(path).toString('utf8')

    it('names the template only to follow it', () => {
      const traces = [...files]
        .filter(([path]) => path !== ORIGIN_FILE)
        .filter(([path, content]) => /temply|create-app/i.test(path + content))
      assert.deepEqual(
        traces.map(([path]) => path),
        [],
      )
      assert.equal(JSON.parse(read(ORIGIN_FILE)).commit, 'abc123')
    })

    it('signs in from its header, without the demo of the template', () => {
      const header = read('apps/web/src/components/Header.tsx')
      assert.match(
        header,
        /<Link to=\{ROUTES\.auth\}[^>]*>\s*Se connecter\s*<\/Link>/,
      )
      assert.doesNotMatch(header, /démo/)
    })

    it('has the mobile app only when asked', () => {
      const mobile = [...files.keys()].some((path) =>
        /^(apps\/mobile|packages\/ui-native)\//.test(path),
      )
      assert.equal(mobile, app.mobile)
      assert.equal('mobile' in JSON.parse(read('package.json')).scripts, mobile)
      for (const path of ['CLAUDE.md', 'README.md', 'knip.json'])
        assert.equal(/(apps|docs)\/mobile/.test(read(path)), mobile, path)
      assert.doesNotMatch(read('README.md'), /<!--/)
    })
  })

it('gives each app its own secret', () => {
  assert.equal(
    developmentEnv('A=1\nJWT_SECRET=\nB=2\n', 'xyz'),
    'A=1\nJWT_SECRET=xyz\nB=2\n',
  )
})

it('tells a folder inside the template from one beside it', () => {
  assert.equal(isInside('/code/temply/app', '/code/temply'), true)
  assert.equal(isInside('/code/temply', '/code/temply'), true)
  assert.equal(isInside('/code/app', '/code/temply'), false)
})
