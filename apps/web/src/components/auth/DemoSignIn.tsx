import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { demoControllerSignIn } from '@temply/api-client'
import { Button, Separator } from '@temply/ui'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'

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
    <div className="space-y-3">
      <Button type="button" fullWidth loading={busy} onClick={signIn}>
        Ouvrir le compte de démo
      </Button>
      <p className="text-muted-foreground text-center text-sm">
        Sans email ni mot de passe. Tous les visiteurs partagent ce compte.
      </p>
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-muted-foreground shrink-0 text-xs">
          ou avec votre compte
        </span>
        <Separator className="flex-1" />
      </div>
    </div>
  )
}
