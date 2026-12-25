// The rules of the phone previews, without network or disk.

/** The Expo channel (and branch) of a pull request. */
export const channelOf = (number) => `pr-${number}`

/** The channel of main's app, which talks to staging and is never removed. */
export const STAGING_CHANNEL = 'staging'

/** The pull request of a channel made here, or null for any other channel. */
export function pullOf(channel) {
  const match = /^pr-([1-9][0-9]{0,5})$/.exec(channel)
  return match ? Number(match[1]) : null
}

/**
 * The server the app talks to. Staging is always up, a preview is not: only a
 * pull request that changes the API needs its own.
 */
export function apiOrigin(files, { preview, staging }) {
  return files.some((file) =>
    /^(apps\/api|packages\/(api-client|shared))\//.test(file),
  )
    ? preview
    : staging
}

/** Expo Go only opens an update made for its own SDK, named this way. */
const runtimeOf = (sdkVersion) => `exposdk:${sdkVersion}`

/**
 * The app config published with the bundle: the app's own, without what only
 * its folder can resolve (plugins), and with Expo Go's runtime version.
 */
export function publishedConfig({ _internal, plugins, ...config }) {
  return {
    expo: { ...config, runtimeVersion: runtimeOf(config.sdkVersion) },
  }
}

/** The address Expo Go opens: always the channel's latest version. */
export function appAddress({ projectId, runtimeVersion, channel }) {
  const query = new URLSearchParams({
    'runtime-version': runtimeVersion,
    'channel-name': channel,
  })
  return `exp://u.expo.dev/${projectId}?${query}`
}

/** The same address as a picture, drawn by Expo. */
function qrPicture({ projectId, runtimeVersion, channel }) {
  const query = new URLSearchParams({ projectId, runtimeVersion, channel })
  return `https://qr.expo.dev/eas-update?${query}`
}

/** The « À tester » section of a pull request's body, comments dropped. */
export function testSteps(body) {
  const text = (body ?? '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '')
  const [, after] = text.split(/^##[ \t]*À tester[ \t]*$/m)
  return after ? after.split(/^#{1,2}[ \t]/m)[0].trim() : ''
}

export const MARKER = '<!-- mobile-preview -->'

/** Where to open it: the project in Expo Go, the QR code, the address. */
function opening(published) {
  const { name, channel } = published
  return [
    `Dans Expo Go, connecté au compte Expo du projet : « ${name} » › \`${channel}\`. Ou avec l’appareil photo de l’iPhone :`,
    '',
    `<img src="${qrPicture(published).replaceAll('&', '&amp;')}" width="220" alt="Code QR de l’app ${channel}">`,
    '',
    `\`${appAddress(published)}\``,
  ]
}

/** The comment kept up to date on the pull request. */
export function commentBody({ published, commit, server, steps }) {
  return [
    MARKER,
    '**L’app sur l’iPhone**',
    '',
    ...opening(published),
    '',
    `Commit \`${commit.slice(0, 7)}\`, serveur ${server} (réseau privé, données de démo). Le code reste le même à chaque commit : fermez l’app et rouvrez-la. Elle disparaît à la fermeture de la PR.`,
    ...(steps ? ['', '**À tester**', '', steps] : []),
  ].join('\n')
}

/** The summary of the run that published main's app. */
export function stagingSummary({ published, commit, server }) {
  return [
    '**L’app du staging sur l’iPhone**',
    '',
    ...opening(published),
    '',
    `Commit \`${commit.slice(0, 7)}\`, serveur ${server} (réseau privé, données de démo). Ce code ne change pas d’une version à l’autre.`,
  ].join('\n')
}
