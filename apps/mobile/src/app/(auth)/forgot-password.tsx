import { Button, Notice, Screen, Text, TextField } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { sendPasswordCode } from '@/lib/account'

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()

  async function submit() {
    const address = email.trim()
    const result = await sendPasswordCode(address)
    setError(result.ok ? undefined : result.message)
    if (result.ok)
      router.push({ pathname: '/new-password', params: { email: address } })
    return result.ok
  }

  return (
    <Screen>
      <Text tone="muted">
        Indiquez votre email. Vous recevrez un code pour choisir un nouveau mot
        de passe.
      </Text>
      {error ? <Notice tone="error">{error}</Notice> : null}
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
      <Button disabled={!email.trim()} onPress={submit}>
        Recevoir un code
      </Button>
    </Screen>
  )
}
