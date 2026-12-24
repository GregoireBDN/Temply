import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { authControllerForgotPassword } from '@temply/api-client'
import { isRateLimited, rateLimitMessage } from '#/lib/api-errors'
import { BandField } from './BandField'
import { BandSubmit } from './bands'
import { ResetCodeForm } from './ResetCodeForm'
import { forgotSchema } from './auth.schemas'
import type { ForgotValues } from './auth.schemas'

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
      <div className="space-y-3">
        <p className="text-[18px] font-medium sm:text-[21px]">
          Consultez {sentTo}
        </p>
        <ResetCodeForm email={sentTo} />
      </div>
    )
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="grid gap-x-3 gap-y-2 sm:grid-cols-2"
      noValidate
    >
      <BandField
        id="forgot-email"
        label="Email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register('email')}
      />
      <BandSubmit loading={form.formState.isSubmitting}>
        Recevoir un code
      </BandSubmit>
    </form>
  )
}
