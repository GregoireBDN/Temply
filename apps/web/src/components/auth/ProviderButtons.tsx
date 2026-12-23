import { useEffect, useState } from 'react'
import type { IconType } from 'react-icons'
import { FaApple } from 'react-icons/fa'
import { FcGoogle } from 'react-icons/fc'
import { oAuthControllerProviders } from '@temply/api-client'
import type { OAuthProvidersDto } from '@temply/api-client'
import { Button, Separator } from '@temply/ui'

const API_URL = import.meta.env['VITE_API_URL'] ?? 'http://localhost:4000'

type Provider = OAuthProvidersDto['web'][number]

const PROVIDERS: Record<Provider, { label: string; icon: IconType }> = {
  apple: { label: 'Continuer avec Apple', icon: FaApple },
  google: { label: 'Continuer avec Google', icon: FcGoogle },
}

/** The providers set up on the server; nothing when there is none. */
export function ProviderButtons() {
  const [providers, setProviders] = useState<Provider[]>([])

  useEffect(() => {
    void oAuthControllerProviders({ throwOnError: false }).then(({ data }) =>
      setProviders(data?.web ?? []),
    )
  }, [])

  if (providers.length === 0) return null
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-muted-foreground shrink-0 text-xs">ou</span>
        <Separator className="flex-1" />
      </div>
      {providers.map((id) => {
        const { label, icon: Icon } = PROVIDERS[id]
        return (
          <Button key={id} asChild fullWidth variant="secondary" outline>
            <a
              href={`${API_URL}/api/auth/${id}`}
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
