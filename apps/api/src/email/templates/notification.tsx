import { env } from '#/config/env'
import { EmailLayout, styles } from './email-layout'

export interface NotificationEmailProps {
  title: string
  body?: string
  /** The page to open, with the address of the app. */
  url: string
}

export function NotificationEmail({
  title,
  body,
  url,
}: NotificationEmailProps) {
  return (
    <EmailLayout
      title={title}
      preview={body ?? title}
      text={body}
      action={{ label: 'Ouvrir', url }}
      unexpected={
        <a href={`${env.APP_URL}/notifications`} style={styles.link}>
          Choisir mes notifications
        </a>
      }
    />
  )
}
