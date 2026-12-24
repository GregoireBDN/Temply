import { useEffect, useState } from 'react'
import { oAuthControllerProviders } from '@temply/api-client'
import type { OAuthProvidersDto } from '@temply/api-client'
import { passkeysSupported } from '#/lib/passkeys'
import { WayButton, WayLink } from './bands'
import type { Tone } from './bands'
import { usePasskeySignIn } from './use-passkey-sign-in'

type Provider = OAuthProvidersDto['web'][number]

const NAMES: Record<Provider, string> = { apple: 'Apple', google: 'Google' }

interface OtherWaysProps {
  tone: Tone
  /** A new account has no passkey yet. */
  withPasskey: boolean
}

/**
 * Without a password, side by side in one band: only what this browser and
 * this server can do.
 */
export function OtherWays({ tone, withPasskey }: OtherWaysProps) {
  const [providers, setProviders] = useState<Provider[]>([])
  // Almost every browser can: the band is there from the server's page on.
  const [supported, setSupported] = useState(true)
  const { busy, signIn } = usePasskeySignIn()

  useEffect(() => {
    setSupported(passkeysSupported())
    void oAuthControllerProviders({ throwOnError: false }).then(({ data }) =>
      setProviders(data?.web ?? []),
    )
  }, [])

  const passkey = withPasskey && supported
  if (providers.length === 0 && !passkey) return null
  return (
    <div className="flex flex-1">
      {passkey && (
        <WayButton
          tone={tone}
          title="Passkey"
          {...(providers.length === 0 && {
            hint: 'Votre visage ou votre empreinte',
          })}
          busy={busy}
          onClick={signIn}
        />
      )}
      {providers.map((id) => (
        <WayLink
          key={id}
          tone={tone}
          title={NAMES[id]}
          href={`/api/auth/${id}`}
        />
      ))}
    </div>
  )
}
