import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { authControllerSecondStep } from '@temply/api-client'
import { Button, Field, FieldLabel, Input } from '@temply/ui'
import { codeErrorMessage } from '#/lib/api-errors'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import { CODE_LENGTH, CodeInput } from './CodeInput'

const HTTP_UNAUTHORIZED = 401

interface SecondStepFormProps {
  /** What the password step answered. */
  challenge: string
  /** Too long since the password: it is asked again. */
  onExpired: () => void
}

/** After the password: the code of the authenticator app, or a recovery code. */
export function SecondStepForm({ challenge, onExpired }: SecondStepFormProps) {
  const [recovery, setRecovery] = useState(false)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const navigate = useNavigate()
  const { refresh } = useAuth()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    const { error, response } = await authControllerSecondStep({
      body: { challenge, code },
    })
    if (!error) {
      await refresh()
      await navigate({ to: ROUTES.home })
      return
    }
    setPending(false)
    setCode('')
    if (response?.status === HTTP_UNAUTHORIZED) onExpired()
    else toast.error(codeErrorMessage(response))
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {recovery ? (
        <Field>
          <FieldLabel htmlFor="recovery-code">Code de secours</FieldLabel>
          <Input
            id="recovery-code"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="xxxxx-xxxxx"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </Field>
      ) : (
        <CodeInput id="second-step" value={code} onChange={setCode} />
      )}
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={code.trim().length < CODE_LENGTH}
      >
        Valider
      </Button>
      <Button
        type="button"
        variant="secondary"
        link
        fullWidth
        onClick={() => {
          setCode('')
          setRecovery(!recovery)
        }}
      >
        {recovery ? 'Utiliser mon app' : 'Utiliser un code de secours'}
      </Button>
    </form>
  )
}
