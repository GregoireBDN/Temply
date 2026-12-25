import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { BandCodeField, BandField } from '@/components/auth/band-field'
import { BandScreen, FormBand, TitleBand } from '@/components/auth/bands'
import { checks } from '@/lib/account'
import { useSession } from '@/lib/session'
import { useAuthForm } from '@/lib/use-auth-form'

/** After the password: the code of the authenticator app, or a recovery code. */
export default function SecondStepScreen() {
  const { challenge } = useLocalSearchParams<{ challenge: string }>()
  const { finishSignIn } = useSession()
  const [recovery, setRecovery] = useState(false)
  const form = useAuthForm(
    { code: recovery ? checks.filled : checks.code },
    ({ code }) => finishSignIn({ challenge, code: code.trim() }),
    'code',
  )

  return (
    <BandScreen>
      <TitleBand title="Votre code" />
      <FormBand
        submit="Valider"
        onSubmit={form.submit}
        message={form.message}
        link={{
          label: recovery ? 'Utiliser mon app' : 'Utiliser un code de secours',
          onPress: () => {
            form.set('code', '')
            setRecovery(!recovery)
          },
        }}
      >
        {recovery ? (
          <BandField
            label="Code de secours"
            placeholder="xxxxx-xxxxx"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            {...form.field('code')}
          />
        ) : (
          <BandCodeField {...form.field('code')} />
        )}
      </FormBand>
    </BandScreen>
  )
}
