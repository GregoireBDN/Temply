import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { authControllerResetPasswordWithCode } from '@temply/api-client'
import { codeErrorMessage } from '#/lib/api-errors'
import { BandField } from './BandField'
import { BandSubmit } from './bands'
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
      <p role="status" className="text-[18px] font-medium sm:text-[21px]">
        Mot de passe changé.
      </p>
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-x-3 gap-y-3 sm:grid-cols-2 sm:items-end"
    >
      <CodeInput id="reset-code" value={code} onChange={setCode} />
      <BandField
        id="reset-code-password"
        label="Nouveau mot de passe"
        type="password"
        autoComplete="new-password"
        placeholder={`${PASSWORD_MIN} caractères minimum`}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <BandSubmit
        loading={pending}
        disabled={code.length < CODE_LENGTH || password.length < PASSWORD_MIN}
      >
        Valider
      </BandSubmit>
    </form>
  )
}
