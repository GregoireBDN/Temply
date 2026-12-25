import { BandField, EmailField } from '@/components/auth/band-field'
import { BandScreen, FormBand, TitleBand } from '@/components/auth/bands'
import { OtherWays } from '@/components/auth/other-ways'
import { checks } from '@/lib/account'
import { useSession } from '@/lib/session'
import { useAuthForm } from '@/lib/use-auth-form'
import { useWaysIn } from '@/lib/ways-in'

export default function SignUpScreen() {
  const { signUp } = useSession()
  const ways = useWaysIn()
  const form = useAuthForm(
    {
      name: checks.filled,
      email: checks.email,
      password: checks.newPassword,
    },
    ({ name, email, password }) =>
      signUp({ name: name.trim(), email: email.trim(), password }),
  )

  return (
    <BandScreen>
      <TitleBand title="Créer un compte" />
      {ways ? (
        <OtherWays
          tone="middle"
          ways={{
            ...ways,
            // A new account has no passkey yet.
            inBrowser: ways.inBrowser.filter((way) => way !== 'passkey'),
          }}
          onError={form.setMessage}
        />
      ) : null}
      <FormBand
        submit="Créer mon compte"
        onSubmit={form.submit}
        message={form.message}
      >
        <BandField
          label="Nom"
          autoComplete="name"
          textContentType="name"
          {...form.field('name')}
        />
        <EmailField {...form.field('email')} />
        <BandField
          label="Mot de passe"
          password
          autoComplete="new-password"
          textContentType="newPassword"
          {...form.field('password')}
        />
      </FormBand>
    </BandScreen>
  )
}
