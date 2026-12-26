import { useRouter } from 'expo-router'
import { EmailField } from '@/components/auth/band-field'
import { BandScreen, FormBand, TitleBand } from '@/components/auth/bands'
import { checks, sendPasswordCode } from '@/lib/account'
import { useAuthForm } from '@/lib/use-auth-form'

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const form = useAuthForm({ email: checks.email }, async (values) => {
    const email = values.email.trim()
    const result = await sendPasswordCode(email)
    if (result.ok) router.push({ pathname: '/new-password', params: { email } })
    return result
  })

  return (
    <BandScreen>
      <TitleBand title="Mot de passe oublié" />
      <FormBand
        submit="Recevoir un code"
        onSubmit={form.submit}
        message={form.message}
      >
        <EmailField {...form.field('email')} />
      </FormBand>
    </BandScreen>
  )
}
