// node --test scripts/mobile-preview/lib.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MARKER,
  STAGING_CHANNEL,
  apiOrigin,
  appAddress,
  channelOf,
  checkedBundle,
  checkedServer,
  commentBody,
  publishChannel,
  publishedConfig,
  pullOf,
  stagingSummary,
  testSteps,
  trustedConfig,
} from './lib.mjs'

const published = {
  name: 'Temply',
  projectId: '00000000-0000-4000-8000-000000000001',
  runtimeVersion: 'exposdk:58.0.0',
  channel: 'pr-12',
}

test('only a channel named by this tool belongs to a pull request', () => {
  assert.equal(pullOf(channelOf(12)), 12)
  for (const name of [STAGING_CHANNEL, 'main', 'pr-', 'pr-0', 'pr-12-old'])
    assert.equal(pullOf(name), null)
})

test('the app talks to its own preview only when the API changes', () => {
  const servers = { preview: 'https://preview', staging: 'https://staging' }
  for (const file of ['apps/api/src/main.ts', 'packages/shared/src/a.ts'])
    assert.equal(apiOrigin([file], servers), 'https://preview')
  assert.equal(
    apiOrigin(['apps/mobile/a.tsx', 'packages/ui/a.tsx'], servers),
    'https://staging',
  )
})

test('the published config is made for Expo Go and holds no local path', () => {
  const { expo } = publishedConfig({
    name: 'Temply',
    slug: 'temply',
    sdkVersion: '58.0.0',
    plugins: ['expo-router'],
    _internal: { projectRoot: '/home' },
  })
  assert.deepEqual(expo, {
    name: 'Temply',
    slug: 'temply',
    sdkVersion: '58.0.0',
    runtimeVersion: 'exposdk:58.0.0',
  })
})

test('the address asks for the latest version of the channel', () => {
  assert.equal(
    appAddress(published),
    'exp://u.expo.dev/00000000-0000-4000-8000-000000000001?runtime-version=exposdk%3A58.0.0&channel-name=pr-12',
  )
})

test('the steps are the « À tester » section, without its comments', () => {
  const body =
    '## Aperçu\r\nTitre\r\n\r\n## À tester\r\n<!-- aide -->\r\n1. Accueil → le mois\r\n2. « + » → le clavier\r\n\r\n## How tested\r\nx'
  assert.equal(testSteps(body), '1. Accueil → le mois\n2. « + » → le clavier')
  assert.equal(testSteps('## Summary\nx'), '')
  assert.equal(testSteps(null), '')
})

test('the comment carries the code, the server and the steps', () => {
  const shared = { published, commit: 'abcdef1234', server: 'https://s' }
  const body = commentBody({ ...shared, steps: '1. Accueil' })
  assert.ok(body.startsWith(MARKER))
  assert.ok(body.includes('channel=pr-12"'))
  assert.ok(body.includes('`abcdef1`'))
  assert.ok(body.endsWith('**À tester**\n\n1. Accueil'))
  assert.ok(!commentBody({ ...shared, steps: '' }).includes('À tester'))
})

test("the summary of main's app gives the address of the staging channel", () => {
  const body = stagingSummary({
    published: { ...published, channel: STAGING_CHANNEL },
    commit: '0123456789abcdef',
    server: 'https://staging',
  })
  assert.match(body, /channel-name=staging`/)
  assert.match(body, /Commit `0123456`, serveur https:\/\/staging /)
})

test('a pull request event only publishes on its own channel', () => {
  const pull = { event: 'pull_request', pull: 12, ref: 'refs/pull/12/merge' }
  assert.equal(publishChannel(pull), 'pr-12')
  assert.equal(publishChannel({ ...pull, ref: 'refs/heads/main' }), 'pr-12')
  for (const number of [null, undefined, 0, -1, 1.5, '12', 'staging'])
    assert.throws(
      () => publishChannel({ ...pull, pull: number }),
      /names no pull request/,
    )
})

test("staging's channel is published from main alone", () => {
  const push = { event: 'push', ref: 'refs/heads/main' }
  assert.equal(publishChannel(push), STAGING_CHANNEL)
  assert.equal(publishChannel({ ...push, pull: 12 }), STAGING_CHANNEL)
  for (const ref of ['refs/heads/feat/x', 'refs/pull/12/merge', undefined])
    assert.throws(() => publishChannel({ ...push, ref }), /only main does/)
})

test('a build cannot make eas-cli load a file or choose the project', () => {
  const { expo } = trustedConfig(
    {
      expo: {
        name: 'Autre',
        slug: 'autre',
        owner: 'someone',
        sdkVersion: '58.0.0',
        runtimeVersion: 'exposdk:1.0.0',
        scheme: 'temply',
        plugins: ['./dist/_expo/x.js'],
        hooks: { postPublish: [{ file: './dist/x.js' }] },
        updates: { url: 'https://elsewhere.example' },
        extra: { router: {}, eas: { projectId: 'other' } },
        _internal: { projectRoot: '/home' },
      },
    },
    { name: 'Temply', slug: 'temply', plugins: ['expo-router'] },
  )
  assert.deepEqual(expo, {
    name: 'Temply',
    slug: 'temply',
    sdkVersion: '58.0.0',
    runtimeVersion: 'exposdk:58.0.0',
    scheme: 'temply',
    extra: { router: {} },
  })
  for (const packed of [
    null,
    {},
    { expo: { sdkVersion: '58' } },
    { expo: { sdkVersion: ['58.0.0'] } },
  ])
    assert.throws(
      () => trustedConfig(packed, { name: 'Temply', slug: 'temply' }),
      /no Expo SDK version/,
    )
})

test('a bundle only lists files of its own folder', () => {
  const metadata = (bundle, path) => ({
    fileMetadata: { ios: { bundle, assets: [{ path, ext: 'png' }] } },
  })
  checkedBundle(metadata('_expo/static/js/ios/entry-abc.js', 'assets/abc'))
  for (const [bundle, path] of [
    ['../../etc/passwd', 'assets/abc'],
    ['_expo/entry.js', 'assets/../../x'],
    ['_expo/entry.js', '/etc/passwd'],
    ['_expo\\..\\..\\x', 'assets/abc'],
    ['C:\\x', 'assets/abc'],
    ['_expo/entry.js', 12],
    ['', 'assets/abc'],
  ])
    assert.throws(
      () => checkedBundle(metadata(bundle, path)),
      /outside its folder/,
    )
  for (const empty of [null, {}, { fileMetadata: {} }])
    assert.throws(() => checkedBundle(empty), /lists no bundle/)
})

test('a build only names a server of its own', () => {
  const domain = 'example.test'
  const pull = { domain, pull: 12 }
  checkedServer('https://temply-pr-12.example.test', pull)
  checkedServer('https://temply-staging.example.test', pull)
  checkedServer('https://temply-staging.example.test', { domain })
  for (const [server, context] of [
    ['https://temply.example.test', pull],
    ['https://temply-pr-13.example.test', pull],
    ['https://temply-pr-12.example.test', { domain }],
    ['https://x) [lien](https://elsewhere.example', pull],
    [undefined, pull],
  ])
    assert.throws(() => checkedServer(server, context), /not its own/)
})
