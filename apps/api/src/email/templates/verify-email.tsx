import { EmailLayout } from './email-layout'

interface VerifyEmailProps {
  verifyUrl: string
  code: string
}

export function VerifyEmail({ verifyUrl, code }: VerifyEmailProps) {
  return (
    <EmailLayout
      title="Confirmez votre email"
      preview={`Votre code : ${code}`}
      action={{ label: 'Confirmer', url: verifyUrl }}
      code={code}
      unexpected="Vous n’avez pas créé de compte ? Ignorez cet email."
    />
  )
}
