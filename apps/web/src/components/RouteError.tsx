import { useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { Button, ErrorState } from '@temply/ui'
import { useEffect, useState } from 'react'
import { errorKindOf } from '#/lib/error-kind'

/**
 * Takes the place of a page that failed. It tries again by itself once the
 * connection is back. The error's own message, in English, is never shown.
 */
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const [retrying, setRetrying] = useState(false)
  // Read once: the browser is back online before the page is.
  const [kind] = useState(() => errorKindOf(error))

  useEffect(() => {
    if (kind !== 'offline') return
    const retry = () => void router.invalidate()
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [kind, router])

  async function onRetry() {
    setRetrying(true)
    await router.invalidate()
    setRetrying(false)
  }

  return (
    <ErrorState
      kind={kind}
      heading="h1"
      action={
        <Button size="lg" loading={retrying} onClick={onRetry}>
          Réessayer
        </Button>
      }
    />
  )
}
