import { useNavigate } from '@tanstack/react-router'
import { FingerprintIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@temply/ui'
import { useAuth } from '#/lib/auth-context'
import { signInAppWithPasskey, signInWithPasskey } from '#/lib/passkeys'
import { ROUTES } from '#/lib/routes'

interface PasskeyButtonProps {
  /** For the mobile app that opened this browser, not for this browser. */
  forApp?: string
}

export function PasskeyButton({ forApp }: PasskeyButtonProps) {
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

  return (
    <Button
      type="button"
      fullWidth
      variant="secondary"
      outline
      loading={busy}
      iconStart={<FingerprintIcon />}
      onClick={signIn}
    >
      Continuer avec une passkey
    </Button>
  )
}
