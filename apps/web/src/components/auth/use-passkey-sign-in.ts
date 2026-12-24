import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '#/lib/auth-context'
import { signInAppWithPasskey, signInWithPasskey } from '#/lib/passkeys'
import { ROUTES } from '#/lib/routes'

/** `forApp`: for the mobile app that opened this browser, not for the browser. */
export function usePasskeySignIn(forApp?: string) {
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const { refresh } = useAuth()

  async function signIn() {
    setBusy(true)
    const result = forApp
      ? await signInAppWithPasskey(forApp)
      : await signInWithPasskey()
    setBusy(false)
    if (result === 'failed') toast.error('Passkey refusée. Réessayez.')
    if (result !== 'done' || forApp) return
    await refresh()
    await navigate({ to: ROUTES.home })
  }

  return { busy, signIn }
}
