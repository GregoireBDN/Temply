import { Text } from '@temply/ui-native'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { BandCodeField, BandField } from '@/components/auth/band-field'
import { BandScreen, FormBand, TitleBand } from '@/components/auth/bands'
import { changePassword, checks, sendPasswordCode } from '@/lib/account'
import { useAuthForm } from '@/lib/use-auth-form'
import { usePasswordSignIn } from '@/lib/use-password-sign-in'

/** After `forgot-password`: the code of the email, then the new password. */
export default function NewPasswordScreen() {
  const { email } = useLocalSearchParams<{ email: string }>()
  const signIn = usePasswordSignIn()
  const [sent, setSent] = useState(false)
  const form = useAuthForm(
    { code: checks.code, password: checks.newPassword },
    async ({ code, password }) => {
      setSent(false)
      const changed = await changePassword({ email, code, password })
      return changed.ok ? signIn({ email, password }) : changed
    },
  )

  async function resend() {
    const result = await sendPasswordCode(email)
    form.setMessage(result.ok ? undefined : result.message)
    setSent(result.ok)
    if (result.ok) form.set('code', '')
    return result.ok
  }

  return (
    <BandScreen>
      <TitleBand title="Nouveau mot de passe" />
      <FormBand
        submit="Valider"
        onSubmit={form.submit}
        message={form.message}
        success={sent ? 'Code renvoyé.' : undefined}
        link={{ label: 'Renvoyer le code', onPress: resend }}
      >
        <Text variant="label">{`Consultez ${email}`}</Text>
        <BandCodeField {...form.field('code')} />
        <BandField
          label="Nouveau mot de passe"
          password
          autoComplete="new-password"
          textContentType="newPassword"
          {...form.field('password')}
        />
      </FormBand>
    </BandScreen>
  )
}
