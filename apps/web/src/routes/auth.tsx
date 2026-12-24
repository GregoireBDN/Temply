import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import {
  BandLink,
  DemoSignIn,
  FormBand,
  ForgotForm,
  LoginForm,
  OtherWays,
  RegisterForm,
  SecondStepForm,
  TitleBand,
} from '#/components/auth'
import { Alert, AlertDescription } from '@temply/ui'
import { getDemoAvailable } from '#/lib/demo'

/** What Google or Apple sign-in comes back with; giving up says nothing. */
const ERRORS = {
  failed: 'Connexion impossible. Réessayez.',
  email_unverified: 'Confirmez d’abord votre email chez Google ou Apple.',
  email_taken: 'Vous avez déjà un compte. Entrez votre mot de passe.',
}

const searchSchema = z.object({
  error: z
    .enum(['failed', 'email_unverified', 'email_taken'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/auth')({
  validateSearch: searchSchema,
  loader: async () => ({
    demo: await getDemoAvailable().catch(() => false),
  }),
  component: AuthPage,
})

type Mode = 'login' | 'register' | 'forgot' | 'second-step'

/** The other screens, one title band above their form. */
const TITLES: Record<Exclude<Mode, 'login'>, string> = {
  register: 'Créer un compte',
  forgot: 'Mot de passe oublié',
  'second-step': 'Votre code',
}

/** Each way in is a band, in the colours of the logo's copies. */
function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [challenge, setChallenge] = useState('')
  const { error } = Route.useSearch()
  const { demo } = Route.useLoaderData()

  if (mode !== 'login') {
    return (
      <main className="flex flex-1 flex-col">
        <TitleBand title={TITLES[mode]}>
          <BandLink onClick={() => setMode('login')}>Se connecter</BandLink>
        </TitleBand>
        {mode === 'register' && <OtherWays tone="middle" withPasskey={false} />}
        <FormBand>
          {mode === 'register' && <RegisterForm />}
          {mode === 'forgot' && <ForgotForm />}
          {mode === 'second-step' && (
            <SecondStepForm
              challenge={challenge}
              onExpired={() => setMode('login')}
            />
          )}
        </FormBand>
      </main>
    )
  }

  return (
    <main className="flex flex-1 flex-col">
      <h1 className="sr-only">Connexion</h1>
      {demo && <DemoSignIn />}
      <OtherWays tone={demo ? 'middle' : 'front'} withPasskey />
      <FormBand
        title="Email"
        aside={
          <BandLink onClick={() => setMode('register')}>
            Créer un compte
          </BandLink>
        }
      >
        <div className="space-y-3">
          {error && (
            <Alert variant="destructive" className="bg-card dark:bg-card py-2">
              <AlertDescription>{ERRORS[error]}</AlertDescription>
            </Alert>
          )}
          <LoginForm
            onSwitchToForgot={() => setMode('forgot')}
            onChallenge={(value) => {
              setChallenge(value)
              setMode('second-step')
            }}
          />
        </div>
      </FormBand>
    </main>
  )
}
