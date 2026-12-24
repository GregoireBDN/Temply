import { useEffect, useState } from 'react'
import type { IconType } from 'react-icons'
import { FaApple } from 'react-icons/fa'
import { FcGoogle } from 'react-icons/fc'
import { oAuthControllerProviders } from '@temply/api-client'
import type { OAuthProvidersDto } from '@temply/api-client'
import { Button, Separator } from '@temply/ui'
import { passkeysSupported } from '#/lib/passkeys'
import { PasskeyButton } from './PasskeyButton'

type Provider = OAuthProvidersDto['web'][number]

const PROVIDERS: Record<Provider, { name: string; icon: IconType }> = {
  apple: { name: 'Apple', icon: FaApple },
  google: { name: 'Google', icon: FcGoogle },
}

interface OtherWaysProps {
  /** A new account has no passkey yet. */
  withPasskey: boolean
  /** The form's own button is not the main one: nothing to set apart. */
  quiet?: boolean
}

/** Without a password: only what this browser and this server can do. */
export function OtherWays({ withPasskey, quiet = false }: OtherWaysProps) {
  const [providers, setProviders] = useState<Provider[]>([])
  // Known in the browser only: the server renders the page without it.
  const [supported, setSupported] = useState(false)

  useEffect(() => {
    setSupported(passkeysSupported())
    void oAuthControllerProviders({ throwOnError: false }).then(({ data }) =>
      setProviders(data?.web ?? []),
    )
  }, [])

  const passkey = withPasskey && supported
  if (providers.length === 0 && !passkey) return null
  return (
    <div className="space-y-3">
      {!quiet && (
        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-muted-foreground shrink-0 text-xs">ou</span>
          <Separator className="flex-1" />
        </div>
      )}
      {passkey && <PasskeyButton />}
      {providers.length > 0 && (
        // Side by side: one line, however many there are.
        <div className="flex gap-2">
          {providers.map((id) => {
            const { name, icon: Icon } = PROVIDERS[id]
            return (
              <Button
                key={id}
                asChild
                variant="secondary"
                outline
                className="flex-1"
              >
                <a
                  href={`/api/auth/${id}`}
                  aria-label={`Continuer avec ${name}`}
                  className="inline-flex items-center gap-2"
                >
                  <Icon aria-hidden />
                  {name}
                </a>
              </Button>
            )
          })}
        </div>
      )}
    </div>
  )
}
