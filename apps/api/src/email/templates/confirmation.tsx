import { EmailLayout } from './email-layout'

/** Before a sensitive action, for an account without a password. */
export function ConfirmationEmail({ code }: { code: string }) {
  return (
    <EmailLayout
      title="Votre code"
      preview={`Votre code : ${code}`}
      code={code}
      unexpected="Vous n’avez rien demandé ? Quelqu’un est peut-être connecté à votre compte : déconnectez vos appareils depuis votre profil."
    />
  )
}
