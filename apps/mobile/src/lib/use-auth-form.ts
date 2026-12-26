import { useState } from 'react'
import type { SignInResult } from './api'

type Check = (value: string) => string | undefined

/**
 * The fields of a sign-in screen. They are checked when the button is pressed;
 * the message of a field goes as soon as it is typed in again.
 */
export function useAuthForm<Name extends string>(
  checks: Record<Name, Check>,
  send: (values: Record<Name, string>) => Promise<SignInResult>,
  /** Emptied when the server refuses it, such as a code. */
  retype?: Name,
) {
  const names = Object.keys(checks) as Name[]
  const [values, setValues] = useState(
    () => Object.fromEntries(names.map((n) => [n, ''])) as Record<Name, string>,
  )
  const [errors, setErrors] = useState<Partial<Record<Name, string>>>({})
  const [message, setMessage] = useState<string>()

  function set(name: Name, value: string) {
    setValues((now) => ({ ...now, [name]: value }))
    setErrors((now) => ({ ...now, [name]: undefined }))
  }

  async function submit() {
    setMessage(undefined)
    const found = names.map((name) => [name, checks[name](values[name])])
    setErrors(Object.fromEntries(found))
    if (found.some(([, error]) => error)) return false
    const result = await send(values)
    if (!result.ok) {
      setMessage(result.message)
      if (retype) set(retype, '')
    }
    return result.ok
  }

  return {
    /** What a `BandField` needs. */
    field: (name: Name) => ({
      value: values[name],
      error: errors[name],
      onChangeText: (value: string) => set(name, value),
    }),
    set,
    /** What went wrong, when it is not about one field. */
    message,
    setMessage,
    submit,
  }
}
