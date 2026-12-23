import {
  Button,
  CODE_LENGTH,
  CodeField,
  Notice,
  Screen,
  Text,
} from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { confirmEmail, sendConfirmationCode } from '@/lib/account'
import { useSession } from '@/lib/session'

export default function ConfirmEmailScreen() {
  const { user, reload } = useSession()
  const router = useRouter()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [sent, setSent] = useState(false)

  async function confirm() {
    setSent(false)
    const result = await confirmEmail(code)
    setError(result.ok ? undefined : result.message)
    if (!result.ok) return false
    await reload()
    router.back()
    return true
  }

  async function resend() {
    const result = await sendConfirmationCode()
    setError(result.ok ? undefined : result.message)
    setSent(result.ok)
    if (result.ok) setCode('')
    return result.ok
  }

  return (
    <Screen>
      <Text tone="muted">{`Consultez ${user?.email ?? 'vos emails'}`}</Text>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {sent ? <Notice tone="success">Code renvoyé.</Notice> : null}
      <CodeField value={code} onChange={setCode} autoFocus />
      <Button disabled={code.length < CODE_LENGTH} onPress={confirm}>
        Confirmer
      </Button>
      <Button variant="ghost" onPress={resend}>
        Renvoyer le code
      </Button>
    </Screen>
  )
}
