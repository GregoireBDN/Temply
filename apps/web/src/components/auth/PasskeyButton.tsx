import { useNavigate } from '@tanstack/react-router'
import { FingerprintIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@temply/ui'
import { useAuth } from '#/lib/auth-context'
import { signInWithPasskey } from '#/lib/passkeys'
import { ROUTES } from '#/lib/routes'

export function PasskeyButton() {
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const { refresh } = useAuth()

  async function signIn() {
    setBusy(true)
    const result = await signInWithPasskey()
    setBusy(false)
    if (result === 'failed') toast.error('Passkey refusée. Réessayez.')
    if (result !== 'done') return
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
