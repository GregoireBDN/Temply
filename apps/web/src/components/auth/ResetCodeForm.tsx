import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { authControllerResetPasswordWithCode } from '@temply/api-client'
import { Button, Field, FieldLabel, PasswordInput } from '@temply/ui'
import { codeErrorMessage } from '#/lib/api-errors'
import { CODE_LENGTH, CodeInput } from './CodeInput'

/** The API's own minimum (`PasswordField`). */
const PASSWORD_MIN = 8

/** Changes the password without opening the email's link. */
export function ResetCodeForm({ email }: { email: string }) {
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    const res = await authControllerResetPasswordWithCode({
      body: { email, code, password },
      throwOnError: false,
    })
    setPending(false)
    if (res.error) toast.error(codeErrorMessage(res.response))
    else setDone(true)
  }

  if (done) {
    return (
      <p role="status" className="text-center text-sm font-medium">
        Mot de passe changé. Vous pouvez vous connecter.
      </p>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <CodeInput id="reset-code" value={code} onChange={setCode} />
      <Field>
        <FieldLabel htmlFor="reset-code-password">
          Nouveau mot de passe ({PASSWORD_MIN} caractères minimum)
        </FieldLabel>
        <PasswordInput
          id="reset-code-password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={code.length < CODE_LENGTH || password.length < PASSWORD_MIN}
      >
        Changer le mot de passe
      </Button>
    </form>
  )
}
