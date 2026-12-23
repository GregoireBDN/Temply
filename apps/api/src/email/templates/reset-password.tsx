import { EmailLayout } from './email-layout'

interface ResetPasswordEmailProps {
  resetUrl: string
  code: string
}

export function ResetPasswordEmail({
  resetUrl,
  code,
}: ResetPasswordEmailProps) {
  return (
    <EmailLayout
      title="Nouveau mot de passe"
      preview={`Votre code : ${code}`}
      action={{ label: 'Choisir un mot de passe', url: resetUrl }}
      code={code}
      unexpected="Vous n’avez rien demandé ? Ignorez cet email, rien ne change."
    />
  )
}
