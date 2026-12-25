import {
  secondFactorControllerSetUp,
  secondFactorControllerTurnOn,
} from '@temply/api-client'
import type { TotpSetupDto } from '@temply/api-client'
import {
  Button,
  CODE_LENGTH,
  CodeField,
  Notice,
  Screen,
  SkeletonList,
  space,
} from '@temply/ui-native'
import { setStringAsync } from 'expo-clipboard'
import { useState } from 'react'
import { Alert, Linking, View } from 'react-native'
import { RecoveryCodes } from '@/components/settings'
import { failure } from '@/lib/api'
import { useOnce } from '@/lib/use-once'

const setUp = () => secondFactorControllerSetUp()

/** The key goes in an authenticator app, whose first code turns it on. */
export default function SecondFactorScreen() {
  const setup = useOnce(setUp, 'La double vérification n’a pas été activée')
  const [codes, setCodes] = useState<string[]>()
  return (
    <Screen>
      {codes ? <RecoveryCodes codes={codes} /> : null}
      {setup && !codes ? <SetUpForm setup={setup} onCodes={setCodes} /> : null}
      {setup ? null : <SkeletonList rows={2} />}
    </Screen>
  )
}

async function openApp(uri: string) {
  try {
    await Linking.openURL(uri)
  } catch {
    Alert.alert('Aucune app de codes sur ce téléphone', 'Copiez la clé.')
  }
}

function SetUpForm({
  setup,
  onCodes,
}: {
  setup: TotpSetupDto
  onCodes: (codes: string[]) => void
}) {
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string>()

  async function copy() {
    const done = await setStringAsync(setup.secret)
    setCopied(done)
    return done
  }

  async function turnOn() {
    const { data, response } = await secondFactorControllerTurnOn({
      body: { code },
    })
    if (data) {
      onCodes(data.codes)
      return true
    }
    const refusal = failure(response?.status, { 400: 'Code incorrect.' })
    setError(refusal.ok ? undefined : refusal.message)
    setCode('')
    return false
  }

  return (
    <>
      <View style={{ gap: space.sm }}>
        <Button variant="secondary" onPress={() => openApp(setup.uri)}>
          Ouvrir mon app de codes
        </Button>
        <Button variant="ghost" onPress={copy}>
          {copied ? 'Clé copiée' : 'Copier la clé'}
        </Button>
      </View>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <CodeField value={code} onChange={setCode} />
      <Button disabled={code.length < CODE_LENGTH} onPress={turnOn}>
        Activer
      </Button>
    </>
  )
}
