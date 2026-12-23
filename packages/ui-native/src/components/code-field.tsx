import { TextField } from './text-field'

/** The API's own length. */
export const CODE_LENGTH = 6

/** The code received by email. iOS offers it above the keyboard by itself. */
export function CodeField({
  label = 'Code reçu par email',
  value,
  onChange,
  autoFocus = false,
}: {
  label?: string
  value: string
  /** Digits only, never more than the code holds, even when pasted. */
  onChange: (code: string) => void
  autoFocus?: boolean
}) {
  return (
    <TextField
      code
      label={label}
      value={value}
      onChangeText={(text) =>
        onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH))
      }
      autoFocus={autoFocus}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
    />
  )
}
