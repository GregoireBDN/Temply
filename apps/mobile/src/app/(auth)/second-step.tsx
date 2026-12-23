import {
  Button,
  CODE_LENGTH,
  CodeField,
  Notice,
  Screen,
  TextField,
} from '@temply/ui-native'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useSession } from '@/lib/session'

/** After the password: the code of the authenticator app, or a recovery code. */
export default function SecondStepScreen() {
  const { challenge } = useLocalSearchParams<{ challenge: string }>()
  const { finishSignIn } = useSession()
  const [recovery, setRecovery] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()

  async function submit() {
    const result = await finishSignIn({ challenge, code })
    setError(result.ok ? undefined : result.message)
    if (!result.ok) setCode('')
    return result.ok
  }

  return (
    <Screen>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {recovery ? (
        <TextField
          label="Code de secours"
          value={code}
          onChangeText={setCode}
          placeholder="xxxxx-xxxxx"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />
      ) : (
        <CodeField value={code} onChange={setCode} autoFocus />
      )}
      <Button disabled={code.trim().length < CODE_LENGTH} onPress={submit}>
        Valider
      </Button>
      <Button
        variant="ghost"
        onPress={() => {
          setCode('')
          setRecovery(!recovery)
        }}
      >
        {recovery ? 'Utiliser mon app' : 'Utiliser un code de secours'}
      </Button>
    </Screen>
  )
}
