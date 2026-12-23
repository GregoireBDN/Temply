import {
  Field,
  FieldLabel,
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@temply/ui'

/** The API's own length. */
export const CODE_LENGTH = 6

/** The code received by email. */
export function CodeInput({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (code: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Code reçu par email</FieldLabel>
      <InputOTP
        id={id}
        maxLength={CODE_LENGTH}
        value={value}
        onChange={onChange}
        pattern="^\d+$"
        inputMode="numeric"
        autoComplete="one-time-code"
        pasteTransformer={(text) => text.replace(/\D/g, '')}
      >
        <InputOTPGroup className="w-full">
          {Array.from({ length: CODE_LENGTH }, (_, index) => (
            <InputOTPSlot
              key={index}
              index={index}
              className="h-11 flex-1 text-lg"
            />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </Field>
  )
}
