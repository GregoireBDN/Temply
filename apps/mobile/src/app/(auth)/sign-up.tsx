import { Button, Notice, Screen, TextField } from '@temply/ui-native'
import { useState } from 'react'
import { useSession } from '@/lib/session'

/** The API's own minimum (`PasswordField`). */
const PASSWORD_MIN = 8

export default function SignUpScreen() {
  const { signUp } = useSession()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const tooShort = password.length > 0 && password.length < PASSWORD_MIN

  async function submit() {
    setError(undefined)
    const result = await signUp({
      name: name.trim(),
      email: email.trim(),
      password,
    })
    if (!result.ok) setError(result.message)
    return result.ok
  }

  return (
    <Screen>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <TextField
        label="Nom"
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="name"
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
      />
      <TextField
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={tooShort ? `Au moins ${PASSWORD_MIN} caractères.` : undefined}
      />
      <Button
        disabled={!name.trim() || !email || password.length < PASSWORD_MIN}
        onPress={submit}
      >
        Créer mon compte
      </Button>
    </Screen>
  )
}
