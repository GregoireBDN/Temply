import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import {
  DemoSignIn,
  ForgotForm,
  LoginForm,
  OtherWays,
  RegisterForm,
  SecondStepForm,
} from '#/components/auth'
import {
  Alert,
  AlertDescription,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@temply/ui'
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

const TEXTS: Record<Mode, { title: string; question: string; action: string }> =
  {
    login: {
      title: 'Connexion',
      question: 'Pas encore de compte ?',
      action: "S'inscrire",
    },
    register: {
      title: 'Créer un compte',
      question: 'Déjà un compte ?',
      action: 'Se connecter',
    },
    forgot: {
      title: 'Mot de passe oublié',
      question: 'Mot de passe retrouvé ?',
      action: 'Se connecter',
    },
    'second-step': {
      title: 'Votre code',
      question: 'Pas votre compte ?',
      action: 'Se connecter',
    },
  }

function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [challenge, setChallenge] = useState('')
  const { error } = Route.useSearch()
  const { demo } = Route.useLoaderData()
  const texts = TEXTS[mode]

  return (
    // What the header leaves of the screen, never the whole screen: no scroll.
    <main className="flex flex-1 items-center justify-center px-4 py-2 sm:py-4">
      {/* A phone is narrow enough to do without the frame. */}
      <Card className="w-full max-w-sm gap-3 max-sm:rounded-none max-sm:bg-transparent max-sm:pt-0 max-sm:ring-0">
        <CardHeader className="text-center max-sm:px-0">
          <CardTitle className="text-2xl">{texts.title}</CardTitle>
        </CardHeader>

        <CardContent className="mb-0 space-y-3 max-sm:px-0">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{ERRORS[error]}</AlertDescription>
            </Alert>
          )}
          {mode === 'login' && demo && <DemoSignIn />}
          {mode === 'login' && (
            <LoginForm
              quiet={demo}
              onSwitchToForgot={() => setMode('forgot')}
              onChallenge={(value) => {
                setChallenge(value)
                setMode('second-step')
              }}
            />
          )}
          {mode === 'second-step' && (
            <SecondStepForm
              challenge={challenge}
              onExpired={() => setMode('login')}
            />
          )}
          {mode === 'register' && <RegisterForm />}
          {mode === 'forgot' && <ForgotForm />}
          {(mode === 'login' || mode === 'register') && (
            <OtherWays
              withPasskey={mode === 'login'}
              quiet={mode === 'login' && demo}
            />
          )}
        </CardContent>

        <CardFooter className="justify-center border-t-0 bg-transparent pt-0 max-sm:px-0 max-sm:pb-0">
          <p className="text-muted-foreground text-center text-sm">
            {texts.question}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-foreground font-medium underline-offset-4 hover:underline"
            >
              {texts.action}
            </button>
          </p>
        </CardFooter>
      </Card>
    </main>
  )
}
