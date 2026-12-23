import {
  Button,
  Notice,
  Screen,
  Text,
  TextField,
  space,
} from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { useSession } from '@/lib/session'

export default function SignInScreen() {
  const { signIn } = useSession()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()

  async function submit() {
    setError(undefined)
    const result = await signIn({ email: email.trim(), password })
    if (!result.ok) setError(result.message)
    return result.ok
  }

  return (
    <Screen withoutHeader centered>
      <View style={{ gap: space.sm }}>
        <Text variant="title" accessibilityRole="header">
          Bon retour
        </Text>
        <Text tone="muted">Connectez-vous pour continuer.</Text>
      </View>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <View style={{ gap: space.lg }}>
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
          autoComplete="current-password"
          textContentType="password"
        />
      </View>
      <View style={{ gap: space.sm }}>
        <Button disabled={!email || !password} onPress={submit}>
          Se connecter
        </Button>
        <Button variant="ghost" onPress={() => router.push('/forgot-password')}>
          Mot de passe oublié ?
        </Button>
        <Button variant="ghost" onPress={() => router.push('/sign-up')}>
          Créer un compte
        </Button>
      </View>
    </Screen>
  )
}
