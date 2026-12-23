import {
  Button,
  CODE_LENGTH,
  CodeField,
  Notice,
  Screen,
  Text,
  TextField,
} from '@temply/ui-native'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { PASSWORD_MIN, changePassword, sendPasswordCode } from '@/lib/account'
import { useSession } from '@/lib/session'

/** After `forgot-password`: the code of the email, then the new password. */
export default function NewPasswordScreen() {
  const { email } = useLocalSearchParams<{ email: string }>()
  const { signIn } = useSession()
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [sent, setSent] = useState(false)
  const tooShort = password.length > 0 && password.length < PASSWORD_MIN

  async function submit() {
    setSent(false)
    const changed = await changePassword({ email, code, password })
    const result = changed.ok ? await signIn({ email, password }) : changed
    setError(result.ok ? undefined : result.message)
    return result.ok
  }

  async function resend() {
    const result = await sendPasswordCode(email)
    setError(result.ok ? undefined : result.message)
    setSent(result.ok)
    if (result.ok) setCode('')
    return result.ok
  }

  return (
    <Screen>
      <Text tone="muted">
        {`Si un compte existe avec ${email}, un code vient d’y être envoyé.`}
      </Text>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {sent ? <Notice tone="success">Un nouveau code est parti.</Notice> : null}
      <CodeField value={code} onChange={setCode} autoFocus />
      <TextField
        label="Nouveau mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={tooShort ? `Au moins ${PASSWORD_MIN} caractères.` : undefined}
      />
      <Button
        disabled={code.length < CODE_LENGTH || password.length < PASSWORD_MIN}
        onPress={submit}
      >
        Changer et me connecter
      </Button>
      <Button variant="ghost" onPress={resend}>
        Renvoyer un code
      </Button>
    </Screen>
  )
}
