import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import {
  confirmControllerSendCode,
  confirmControllerWays,
  confirmControllerWithCode,
  confirmControllerWithPassword,
} from '@temply/api-client'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  PasswordInput,
} from '@temply/ui'
import {
  codeErrorMessage,
  isRateLimited,
  rateLimitMessage,
} from '#/lib/api-errors'
import { setIdentityCheck } from '#/lib/identity-check'
import { CODE_LENGTH, CodeInput } from './CodeInput'

/** `email`: no password, or forgotten, and no code sent yet. */
type Way = 'password' | 'email' | 'code'

/** Opens by itself when the API asks who is there before a sensitive action. */
export function IdentityDialog() {
  const [way, setWay] = useState<Way>()
  const answer = useRef<(confirmed: boolean) => void>(undefined)

  useEffect(() => {
    setIdentityCheck(async () => {
      const { data } = await confirmControllerWays()
      if (!data) return false
      answer.current?.(false)
      setWay(data.password ? 'password' : 'email')
      return new Promise<boolean>((resolve) => {
        answer.current = resolve
      })
    })
  }, [])

  function close(confirmed: boolean) {
    setWay(undefined)
    answer.current?.(confirmed)
    answer.current = undefined
  }

  return (
    <Dialog open={way !== undefined} onOpenChange={() => close(false)}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Est-ce bien vous ?</DialogTitle>
        </DialogHeader>
        {way && (
          <IdentityForm way={way} onWay={setWay} onDone={() => close(true)} />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IdentityFormProps {
  way: Way
  onWay: (way: Way) => void
  onDone: () => void
}

function IdentityForm({ way, onWay, onDone }: IdentityFormProps) {
  const [value, setValue] = useState('')
  const [pending, setPending] = useState(false)

  async function sendCode() {
    setPending(true)
    const { error, response } = await confirmControllerSendCode()
    setPending(false)
    setValue('')
    if (error || !response?.ok) toast.error(failure(way, response))
    else onWay('code')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    // A form inside a dialog opened over another form: only this one is sent.
    event.stopPropagation()
    if (way === 'email') return sendCode()
    setPending(true)
    const { response } =
      way === 'password'
        ? await confirmControllerWithPassword({ body: { password: value } })
        : await confirmControllerWithCode({ body: { code: value } })
    setPending(false)
    if (response?.ok) onDone()
    else toast.error(failure(way, response))
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {way === 'password' && (
        <Field>
          <FieldLabel htmlFor="identity-password">Mot de passe</FieldLabel>
          <PasswordInput
            id="identity-password"
            autoFocus
            autoComplete="current-password"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
      )}
      {way === 'code' && (
        <CodeInput id="identity-code" value={value} onChange={setValue} />
      )}
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={
          (way === 'password' && !value) ||
          (way === 'code' && value.length < CODE_LENGTH)
        }
      >
        {way === 'email' ? 'Recevoir un code par email' : 'Valider'}
      </Button>
      {way === 'password' && (
        <Button
          type="button"
          variant="secondary"
          link
          fullWidth
          disabled={pending}
          onClick={sendCode}
        >
          Recevoir un code par email
        </Button>
      )}
    </form>
  )
}

function failure(way: Way, response?: Response): string {
  if (isRateLimited(response)) return rateLimitMessage(response)
  if (way === 'password' && response?.status === 400)
    return 'Mot de passe incorrect.'
  return codeErrorMessage(response)
}
