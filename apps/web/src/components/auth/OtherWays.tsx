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

const PROVIDERS: Record<Provider, { label: string; icon: IconType }> = {
  apple: { label: 'Continuer avec Apple', icon: FaApple },
  google: { label: 'Continuer avec Google', icon: FcGoogle },
}

interface OtherWaysProps {
  /** A new account has no passkey yet. */
  withPasskey: boolean
}

/** Without a password: only what this browser and this server can do. */
export function OtherWays({ withPasskey }: OtherWaysProps) {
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
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-muted-foreground shrink-0 text-xs">ou</span>
        <Separator className="flex-1" />
      </div>
      {passkey && <PasskeyButton />}
      {providers.map((id) => {
        const { label, icon: Icon } = PROVIDERS[id]
        return (
          <Button key={id} asChild fullWidth variant="secondary" outline>
            <a
              href={`/api/auth/${id}`}
              className="inline-flex items-center gap-2"
            >
              <Icon aria-hidden />
              {label}
            </a>
          </Button>
        )
      })}
    </div>
  )
}
