import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ForgotForm, LoginForm, RegisterForm } from '#/components/auth'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Separator,
} from '@temply/ui'
import { FcGoogle } from 'react-icons/fc'

export const Route = createFileRoute('/auth')({
  component: AuthPage,
})

const API_URL = import.meta.env['VITE_API_URL'] ?? 'http://localhost:4000'

type Mode = 'login' | 'register' | 'forgot'

const TEXTS: Record<
  Mode,
  { title: string; description: string; question: string; action: string }
> = {
  login: {
    title: 'Connexion',
    description: 'Connectez-vous à votre compte Temply',
    question: 'Pas encore de compte ?',
    action: "S'inscrire",
  },
  register: {
    title: 'Créer un compte',
    description: 'Créez votre compte Temply',
    question: 'Déjà un compte ?',
    action: 'Se connecter',
  },
  forgot: {
    title: 'Mot de passe oublié',
    description: 'Choisissez un nouveau mot de passe avec votre email',
    question: 'Mot de passe retrouvé ou changé ?',
    action: 'Se connecter',
  },
}

function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const texts = TEXTS[mode]

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{texts.title}</CardTitle>
          <CardDescription>{texts.description}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {mode !== 'forgot' && <GoogleButton />}
          {mode === 'login' && (
            <LoginForm onSwitchToForgot={() => setMode('forgot')} />
          )}
          {mode === 'register' && <RegisterForm />}
          {mode === 'forgot' && <ForgotForm />}
        </CardContent>

        <CardFooter className="justify-center">
          <p className="text-muted-foreground text-sm">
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
    </div>
  )
}

function GoogleButton() {
  return (
    <>
      <Button asChild fullWidth variant="secondary" outline>
        <a
          href={`${API_URL}/api/auth/google`}
          className="inline-flex items-center gap-2"
        >
          <FcGoogle />
          Continuer avec Google
        </a>
      </Button>
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-muted-foreground shrink-0 text-xs">ou</span>
        <Separator className="flex-1" />
      </div>
    </>
  )
}
