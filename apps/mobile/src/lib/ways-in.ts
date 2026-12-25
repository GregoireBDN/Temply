import type { OAuthProvidersDto } from '@temply/api-client'
import { useEffect, useState } from 'react'
import { demoAvailable, otherWays } from './api'
import type { BrowserWay } from './api'
import { appleSheetAvailable } from './apple'

/** What this phone and this server can do without a password. */
export interface WaysIn {
  demo: boolean
  /** Apple has its own sheet on an iPhone; the rest goes through the browser. */
  appleSheet: boolean
  inBrowser: BrowserWay[]
}

/** The last answer, so that the next screen does not wait for it again. */
let known: WaysIn | undefined

function sort(
  { web, native, passkey }: OAuthProvidersDto,
  onApple: boolean,
): Omit<WaysIn, 'demo'> {
  const appleSheet = onApple && native.includes('apple')
  const inBrowser: BrowserWay[] = web.filter(
    (id) => id !== 'apple' || !appleSheet,
  )
  // First, as on the web.
  if (passkey) inBrowser.unshift('passkey')
  return { appleSheet, inBrowser }
}

/** `undefined` until the server has answered. */
export function useWaysIn(): WaysIn | undefined {
  const [ways, setWays] = useState(known)

  useEffect(() => {
    void Promise.all([
      demoAvailable().catch(() => false),
      otherWays(),
      appleSheetAvailable(),
    ]).then(
      ([demo, others, onApple]) => {
        known = { demo, ...sort(others, onApple) }
        setWays(known)
      },
      () => undefined,
    )
  }, [])

  return ways
}
