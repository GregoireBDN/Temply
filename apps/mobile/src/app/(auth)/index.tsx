import { useTheme } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { BandField, EmailField } from '@/components/auth/band-field'
import { BandLink } from '@/components/auth/band-link'
import {
  BAND_HEIGHT,
  BandScreen,
  FormBand,
  TitleBand,
} from '@/components/auth/bands'
import { DemoSignIn } from '@/components/auth/demo-sign-in'
import { OtherWays } from '@/components/auth/other-ways'
import { checks } from '@/lib/account'
import { useAuthForm } from '@/lib/use-auth-form'
import { usePasswordSignIn } from '@/lib/use-password-sign-in'
import { useWaysIn } from '@/lib/ways-in'

export default function SignInScreen() {
  const signIn = usePasswordSignIn()
  const router = useRouter()
  const form = useAuthForm(
    { email: checks.email, password: checks.filled },
    ({ email, password }) => signIn({ email: email.trim(), password }),
  )

  return (
    <BandScreen withoutHeader>
      <WaysIn onError={form.setMessage} />
      <FormBand
        title="Email"
        aside={
          <BandLink onPress={() => router.push('/sign-up')}>
            Créer un compte
          </BandLink>
        }
        submit="Se connecter"
        onSubmit={form.submit}
        message={form.message}
        link={{
          label: 'Mot de passe oublié ?',
          onPress: () => router.push('/forgot-password'),
        }}
      >
        <EmailField {...form.field('email')} />
        <BandField
          label="Mot de passe"
          password
          autoComplete="current-password"
          textContentType="password"
          {...form.field('password')}
        />
      </FormBand>
    </BandScreen>
  )
}

/** There is always a front band, so the form stays where it is. */
function WaysIn({
  onError,
}: {
  onError: (message: string | undefined) => void
}) {
  const { bands } = useTheme()
  const ways = useWaysIn()
  if (!ways)
    return (
      <View style={{ height: BAND_HEIGHT, backgroundColor: bands.front }} />
    )
  const { demo, appleSheet, inBrowser } = ways
  if (!demo && !appleSheet && inBrowser.length === 0)
    return <TitleBand title="Connexion" withoutHeader />
  return (
    <>
      {demo ? <DemoSignIn onError={onError} /> : null}
      <OtherWays
        tone={demo ? 'middle' : 'front'}
        ways={ways}
        onError={onError}
      />
    </>
  )
}
