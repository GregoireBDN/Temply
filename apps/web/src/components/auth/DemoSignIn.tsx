import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { demoControllerSignIn } from '@temply/api-client'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import { WayButton } from './bands'

/** One tap, nothing to type: the account every visitor shares. */
export function DemoSignIn() {
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const { refresh } = useAuth()

  async function signIn() {
    setBusy(true)
    const { error } = await demoControllerSignIn({ throwOnError: false })
    if (error) {
      setBusy(false)
      toast.error('La démo ne répond pas. Réessayez.')
      return
    }
    await refresh()
    await navigate({ to: ROUTES.home })
  }

  return (
    <WayButton
      tone="front"
      title="Démo"
      hint="Rien à saisir, compte partagé par tous"
      busy={busy}
      onClick={signIn}
    />
  )
}
