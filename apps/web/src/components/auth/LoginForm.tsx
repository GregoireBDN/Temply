import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import { authControllerLogin } from '@temply/api-client'
import {
  isRateLimited,
  rateLimitMessage,
  rateLimitWarning,
} from '#/lib/api-errors'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import {
  Alert,
  AlertAction,
  AlertDescription,
  Button,
  Field,
  FieldError,
  FieldLabel,
  Input,
  PasswordInput,
} from '@temply/ui'
import { loginSchema } from './auth.schemas'
import type { LoginValues } from './auth.schemas'

interface LoginFormProps {
  onSwitchToForgot: () => void
  /** The password is right, and a code of the authenticator app is needed. */
  onChallenge: (challenge: string) => void
  /** Another button of the screen is the main one: the demo's. */
  quiet?: boolean
}

export function LoginForm({
  onSwitchToForgot,
  onChallenge,
  quiet = false,
}: LoginFormProps) {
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
      className="space-y-3"
      noValidate
    >
      <Field data-invalid={!!form.formState.errors.email}>
        <FieldLabel htmlFor="login-email">Email</FieldLabel>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          aria-invalid={!!form.formState.errors.email}
          {...form.register('email')}
        />
        {form.formState.errors.email && (
          <FieldError>{form.formState.errors.email.message}</FieldError>
        )}
      </Field>

      <Field
        data-invalid={!!form.formState.errors.password}
        className="relative"
      >
        <FieldLabel htmlFor="login-password">Mot de passe</FieldLabel>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          aria-invalid={!!form.formState.errors.password}
          {...form.register('password')}
        />
        {form.formState.errors.password && (
          <FieldError>{form.formState.errors.password.message}</FieldError>
        )}
        {/* On the label's line, but after the field for the keyboard. The
            finger's area grows upwards, not over the field. */}
        <div className="absolute top-0 right-0 w-auto!">
          <Button
            type="button"
            variant="secondary"
            link
            size="xs"
            className="px-0 pointer-coarse:after:-top-[11px] pointer-coarse:after:bottom-0"
            aria-label="Mot de passe oublié ?"
            onClick={onSwitchToForgot}
          >
            Oublié ?
          </Button>
        </div>
      </Field>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
          <AlertAction onClick={() => setError(null)} aria-label="Fermer">
            <X className="size-3.5" />
          </AlertAction>
        </Alert>
      )}

      <Button
        type="submit"
        fullWidth
        variant={quiet ? 'secondary' : 'primary'}
        outline={quiet}
        loading={form.formState.isSubmitting}
      >
        Se connecter
      </Button>
    </form>
  )
}
