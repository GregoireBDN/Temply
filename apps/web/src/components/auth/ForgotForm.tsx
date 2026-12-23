import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { authControllerForgotPassword } from '@temply/api-client'
import { isRateLimited, rateLimitMessage } from '#/lib/api-errors'
import { ResetCodeForm } from './ResetCodeForm'
import { forgotSchema } from './auth.schemas'
import type { ForgotValues } from './auth.schemas'
import { Button, Field, FieldError, FieldLabel, Input } from '@temply/ui'

export function ForgotForm() {
  const [sentTo, setSentTo] = useState<string>()

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotValues) {
    const res = await authControllerForgotPassword({
      body: values,
      throwOnError: false,
    })
    if (isRateLimited(res.response)) {
      toast.error(rateLimitMessage(res.response))
      return
    }
    setSentTo(values.email)
  }

  if (sentTo) {
    return (
      <div className="space-y-4 py-4">
        <p className="text-muted-foreground text-center text-sm">
          Si cet email est associé à un compte, un lien de réinitialisation vous
          a été envoyé. Ouvrez-le, ou entrez le code de l&apos;email ici.
        </p>
        <ResetCodeForm email={sentTo} />
      </div>
    )
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-3"
      noValidate
    >
      <Field data-invalid={!!form.formState.errors.email}>
        <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          aria-invalid={!!form.formState.errors.email}
          {...form.register('email')}
        />
        {form.formState.errors.email && (
          <FieldError>{form.formState.errors.email.message}</FieldError>
        )}
      </Field>
      <Button type="submit" fullWidth loading={form.formState.isSubmitting}>
        Envoyer le lien
      </Button>
    </form>
  )
}
