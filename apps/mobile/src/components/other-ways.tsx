import type { OAuthProvidersDto } from '@temply/api-client'
import { Button } from '@temply/ui-native'
import { useEffect, useState } from 'react'
import { otherWays } from '@/lib/api'
import type { BrowserWay } from '@/lib/api'
import { appleSheetAvailable } from '@/lib/apple'
import { askBrowser } from '@/lib/browser'
import { useSession } from '@/lib/session'
import { AppleButton } from './apple-button'

const LABELS: Record<BrowserWay, string> = {
  apple: 'Continuer avec Apple',
  google: 'Continuer avec Google',
  passkey: 'Continuer avec une passkey',
}

interface OtherWaysProps {
  onError: (message: string | undefined) => void
}

/** Apple has its own sheet on an iPhone; the rest goes through the browser. */
function sort({ web, native, passkey }: OAuthProvidersDto, onApple: boolean) {
  const appleSheet = onApple && native.includes('apple')
  const inBrowser: BrowserWay[] = web.filter(
    (id) => id !== 'apple' || !appleSheet,
  )
  if (passkey) inBrowser.push('passkey')
  return { appleSheet, inBrowser }
}

/** Without a password: only what this phone and this server can do. */
export function OtherWays({ onError }: OtherWaysProps) {
  const { finishInBrowser } = useSession()
  const [{ appleSheet, inBrowser }, setWays] = useState(() =>
    sort({ web: [], native: [], passkey: false }, false),
  )

  useEffect(() => {
    void Promise.all([otherWays(), appleSheetAvailable()]).then(
      ([ways, onApple]) => setWays(sort(ways, onApple)),
      () => undefined,
    )
  }, [])

  async function open(way: BrowserWay) {
    onError(undefined)
    try {
      const answer = await askBrowser(way)
      if (!answer) return
      if ('refusal' in answer) {
        onError(answer.refusal)
        return false
      }
      const result = await finishInBrowser(answer)
      if (!result.ok) onError(result.message)
      return result.ok
    } catch {
      onError('Connexion impossible. Réessayez.')
      return false
    }
  }

  return (
    <>
      {appleSheet ? <AppleButton onError={onError} /> : null}
      {inBrowser.map((way) => (
        <Button key={way} variant="secondary" onPress={() => open(way)}>
          {LABELS[way]}
        </Button>
      ))}
    </>
  )
}
