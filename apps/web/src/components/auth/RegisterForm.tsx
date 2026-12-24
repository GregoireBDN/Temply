import { authControllerRegister } from '@temply/api-client'
import { isRateLimited, rateLimitMessage } from '#/lib/api-errors'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { BandField } from './BandField'
import { BandSubmit } from './bands'
import { registerSchema } from './auth.schemas'
import type { RegisterValues } from './auth.schemas'

export function RegisterForm() {
  const navigate = useNavigate()
  const { refresh } = useAuth()

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', name: '', password: '', confirmPassword: '' },
  })

  async function onSubmit(values: RegisterValues) {
    const res = await authControllerRegister({
      body: {
        email: values.email,
        name: values.name,
        password: values.password,
      },
      throwOnError: false,
    })
    if (res.error) {
      toast.error(
        isRateLimited(res.response)
          ? rateLimitMessage(res.response)
          : getErrorMessage(res.error),
      )
      return
    }
    await refresh()
    await navigate({ to: ROUTES.verifyEmail })
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="grid gap-x-3 gap-y-2 sm:grid-cols-2 sm:gap-y-3"
      noValidate
    >
      <BandField
        id="register-name"
        label="Nom"
        type="text"
        autoComplete="name"
        error={form.formState.errors.name?.message}
        {...form.register('name')}
      />
      <BandField
        id="register-email"
        label="Email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register('email')}
      />
      <BandField
        id="register-password"
        label="Mot de passe"
        type="password"
        autoComplete="new-password"
        error={form.formState.errors.password?.message}
        {...form.register('password')}
      />
      <BandField
        id="register-confirm-password"
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        error={form.formState.errors.confirmPassword?.message}
        {...form.register('confirmPassword')}
      />
      <BandSubmit loading={form.formState.isSubmitting}>
        Créer un compte
      </BandSubmit>
    </form>
  )
}

function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return 'Une erreur est survenue'
}
