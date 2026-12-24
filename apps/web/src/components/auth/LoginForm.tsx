import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { authControllerLogin } from '@temply/api-client'
import {
  isRateLimited,
  rateLimitMessage,
  rateLimitWarning,
} from '#/lib/api-errors'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import { Alert, AlertDescription } from '@temply/ui'
import { BandField } from './BandField'
import { BandLink, BandSubmit } from './bands'
import { loginSchema } from './auth.schemas'
import type { LoginValues } from './auth.schemas'

interface LoginFormProps {
  onSwitchToForgot: () => void
  /** The password is right, and a code of the authenticator app is needed. */
  onChallenge: (challenge: string) => void
}

export function LoginForm({ onSwitchToForgot, onChallenge }: LoginFormProps) {
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { refresh } = useAuth()

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(values: LoginValues) {
    setError(null)
    const res = await authControllerLogin({ body: values, throwOnError: false })
    if (res.error) {
      if (isRateLimited(res.response)) {
        setError(rateLimitMessage(res.response))
        return
      }
      const warning = rateLimitWarning(res.response)
      setError(
        warning
          ? `Email ou mot de passe incorrect. ${warning}`
          : 'Email ou mot de passe incorrect',
      )
      return
    }
    if (res.data?.challenge) {
      onChallenge(res.data.challenge)
      return
    }
    await refresh()
    await navigate({ to: ROUTES.home })
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="grid gap-x-3 gap-y-2 sm:grid-cols-2 sm:gap-y-3"
      noValidate
    >
      <BandField
        id="login-email"
        label="Email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register('email')}
      />
      <BandField
        id="login-password"
        label="Mot de passe"
        type="password"
        autoComplete="current-password"
        error={form.formState.errors.password?.message}
        {...form.register('password')}
      />

      {error && (
        <Alert
          variant="destructive"
          className="bg-card dark:bg-card py-2 sm:col-span-2"
        >
          <AlertDescription className="text-[16px]">{error}</AlertDescription>
        </Alert>
      )}

      <BandSubmit loading={form.formState.isSubmitting}>
        Se connecter
      </BandSubmit>
      <BandLink onClick={onSwitchToForgot} className="justify-self-start">
        Mot de passe oublié ?
      </BandLink>
    </form>
  )
}
