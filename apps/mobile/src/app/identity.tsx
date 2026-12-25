import { confirmControllerWays } from '@temply/api-client'
import type { ConfirmWaysDto } from '@temply/api-client'
import {
  Button,
  CODE_LENGTH,
  CodeField,
  Notice,
  Sheet,
  Skeleton,
  TOUCH_TARGET,
  TextField,
} from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
  proveWithCode,
  proveWithPassword,
  sendIdentityCode,
} from '@/lib/account'
import type { SignInResult } from '@/lib/api'
import { answerIdentity } from '@/lib/identity-check'

/** `email`: no password, or forgotten, and no code sent yet. */
type Way = 'password' | 'email' | 'code'

/** Opens by itself when the API asks who is there before a sensitive action. */
export default function IdentitySheet() {
  const router = useRouter()
  const [way, setWay] = useState<Way>()
  const [error, setError] = useState<string>()

  const show = useCallback(({ data }: { data?: ConfirmWaysDto }) => {
    if (data) setWay(data.password ? 'password' : 'email')
    setError(data ? undefined : 'Impossible de joindre le serveur.')
    return Boolean(data)
  }, [])
  const read = () => confirmControllerWays().then(show)

  useEffect(() => {
    void confirmControllerWays().then(show)
    // Closed with a swipe: the person gives up.
    return () => answerIdentity(false)
  }, [show])

  async function sendCode() {
    const result = await sendIdentityCode()
    setError(result.ok ? undefined : result.message)
    if (result.ok) setWay('code')
    return result.ok
  }

  async function prove(attempt: Promise<SignInResult>) {
    const result = await attempt
    setError(result.ok ? undefined : result.message)
    if (!result.ok) return false
    answerIdentity(true)
    router.back()
    return true
  }

  return (
    <Sheet title="Est-ce bien vous ?">
      {error ? <Notice tone="error">{error}</Notice> : null}
      {!way && !error ? <Skeleton height={TOUCH_TARGET} /> : null}
      {!way && error ? <Button onPress={read}>Réessayer</Button> : null}
      {way === 'password' ? (
        <PasswordForm onSubmit={(value) => prove(proveWithPassword(value))} />
      ) : null}
      {way === 'code' ? (
        <CodeForm onSubmit={(value) => prove(proveWithCode(value))} />
      ) : null}
      {way === 'password' || way === 'email' ? (
        <Button
          variant={way === 'email' ? 'primary' : 'ghost'}
          onPress={sendCode}
        >
          Recevoir un code par email
        </Button>
      ) : null}
    </Sheet>
  )
}

interface FormProps {
  onSubmit: (value: string) => Promise<boolean>
}

function PasswordForm({ onSubmit }: FormProps) {
  const [password, setPassword] = useState('')
  return (
    <>
      <TextField
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoFocus
        autoComplete="current-password"
        textContentType="password"
      />
      <Button disabled={!password} onPress={() => onSubmit(password)}>
        Valider
      </Button>
    </>
  )
}

function CodeForm({ onSubmit }: FormProps) {
  const [code, setCode] = useState('')
  return (
    <>
      <CodeField value={code} onChange={setCode} autoFocus />
      <Button
        disabled={code.length < CODE_LENGTH}
        onPress={() => onSubmit(code)}
      >
        Valider
      </Button>
    </>
  )
}
