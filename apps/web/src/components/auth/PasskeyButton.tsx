import { FingerprintIcon } from 'lucide-react'
import { Button } from '@temply/ui'
import { usePasskeySignIn } from './use-passkey-sign-in'

/** On the page the mobile app opens: its passkey is for the app. */
export function PasskeyButton({ forApp }: { forApp: string }) {
  const { busy, signIn } = usePasskeySignIn(forApp)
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
      Utiliser une passkey
    </Button>
  )
}
