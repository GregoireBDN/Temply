import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { authControllerVerifyEmailWithCode } from '@temply/api-client'
import { Button } from '@temply/ui'
import { codeErrorMessage } from '#/lib/api-errors'
import { CODE_LENGTH, CodeInput } from './CodeInput'

export function VerifyCodeForm({ onVerified }: { onVerified: () => void }) {
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    const res = await authControllerVerifyEmailWithCode({
      body: { code },
      throwOnError: false,
    })
    setPending(false)
    if (res.error) toast.error(codeErrorMessage(res.response))
    else onVerified()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <CodeInput id="verify-code" value={code} onChange={setCode} />
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={code.length < CODE_LENGTH}
      >
        Confirmer
      </Button>
    </form>
  )
}
