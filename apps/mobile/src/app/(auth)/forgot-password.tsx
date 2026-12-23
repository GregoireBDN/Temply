import { authControllerForgotPassword } from '@temply/api-client'
import { Button, Notice, Screen, Text, TextField } from '@temply/ui-native'
import { useState } from 'react'

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const [result, setResult] = useState<'sent' | 'failed'>()

  async function submit() {
    const { data } = await authControllerForgotPassword({
      body: { email: email.trim() },
    })
    setResult(data ? 'sent' : 'failed')
    return Boolean(data)
  }

  return (
    <Screen>
      <Text tone="muted">
        Indiquez votre email. Si un compte existe, vous recevrez un lien pour
        choisir un nouveau mot de passe.
      </Text>
      {result === 'sent' ? (
        <Notice tone="success">
          Si un compte existe avec cet email, le lien est parti.
        </Notice>
      ) : null}
      {result === 'failed' ? (
        <Notice tone="error">L’envoi a échoué. Réessayez.</Notice>
      ) : null}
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
      <Button disabled={!email} onPress={submit}>
        Envoyer le lien
      </Button>
    </Screen>
  )
}
