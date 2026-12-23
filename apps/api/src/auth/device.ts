/**
 * Coarse name of the device behind a sign-in, for the list of sessions:
 * "Safari · iPhone". The raw User-Agent is never stored.
 */
const MAX_HEADER_LENGTH = 512

/** What the mobile app says it runs on (`x-app-platform`). */
const APP_PLATFORMS: Record<string, string> = {
  ios: 'App · iPhone',
  ipados: 'App · iPad',
  android: 'App · Android',
}

/** The first match wins: Edge and Opera also say "Chrome". */
const BROWSERS: [RegExp, string][] = [
  [/\bEdg(?:e|A|iOS)?\//, 'Edge'],
  [/\b(?:OPR|Opera)\//, 'Opera'],
  [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\b(?:Firefox|FxiOS)\//, 'Firefox'],
  [/\b(?:Chrome|CriOS|Chromium)\//, 'Chrome'],
  [/\bAppleWebKit\/.*\bSafari\//, 'Safari'],
]

const SYSTEMS: [RegExp, string][] = [
  [/\biPhone\b/, 'iPhone'],
  [/\biPad\b/, 'iPad'],
  [/\bAndroid\b/, 'Android'],
  [/\bCrOS\b/, 'ChromeOS'],
  [/\bMacintosh\b/, 'Mac'],
  [/\bWindows\b/, 'Windows'],
  [/\bLinux\b/, 'Linux'],
]

const find = (rules: [RegExp, string][], text: string) =>
  rules.find(([pattern]) => pattern.test(text))?.[1]

export function describeDevice(headers: {
  userAgent?: string
  appPlatform?: string
}): string | null {
  if (headers.appPlatform && Object.hasOwn(APP_PLATFORMS, headers.appPlatform))
    return APP_PLATFORMS[headers.appPlatform]
  const agent = (headers.userAgent ?? '').slice(0, MAX_HEADER_LENGTH)
  const parts = [find(BROWSERS, agent), find(SYSTEMS, agent)].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}
