import { TextField } from './text-field'

/** The API's own length. */
export const CODE_LENGTH = 6

/** What the field of a code needs: digits only, never more than it holds. */
export function codeInput(onChange: (code: string) => void) {
  return {
    onChangeText: (text: string) =>
      onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH)),
    keyboardType: 'number-pad',
    autoComplete: 'one-time-code',
    textContentType: 'oneTimeCode',
  } as const
}

/** The code received by email: iOS offers it above the keyboard by itself. */
export function CodeField({
  label = 'Code',
  value,
  onChange,
  autoFocus = false,
}: {
  label?: string
  value: string
  onChange: (code: string) => void
  autoFocus?: boolean
}) {
  return (
    <TextField
      code
      label={label}
      value={value}
      {...codeInput(onChange)}
      autoFocus={autoFocus}
    />
  )
}
