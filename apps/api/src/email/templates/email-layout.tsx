import type { ReactNode } from 'react'
import { emailTokens as t } from '#/email/tokens'

const APP_NAME = 'Temply'
const APP_URL = process.env['APP_URL'] ?? 'http://localhost:3000'

interface EmailLayoutProps {
  title: string
  /** Shown by the inbox under the subject. */
  preview: string
  /** The one button of the email, when it has a page to open. */
  action?: { label: string; url: string }
  /** The same thing without the button, for an email read on another device. */
  code?: string
  /** Above the button. */
  text?: string
  /** What to do when the email was not expected. */
  unexpected: ReactNode
}

/**
 * The look of every email. Plain tables and inline styles: many mail apps
 * ignore everything else.
 */
export function EmailLayout(props: EmailLayoutProps) {
  const { title, preview, action, code, text, unexpected } = props
  return (
    <html lang="fr">
      <head>
        <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
      </head>
      <body style={styles.body}>
        <div style={styles.preview}>{preview}</div>
        <Table style={styles.container}>
          <Row style={styles.header}>
            <img
              src={`${APP_URL}/icons/icon-192.png`} // Gmail shows no SVG
              alt={APP_NAME}
              height={36}
              style={styles.logo}
            />
          </Row>
          <Row style={styles.content}>
            <h1 style={styles.title}>{title}</h1>
            {text ? <p style={styles.text}>{text}</p> : null}
            {action ? (
              <p style={styles.action}>
                <a href={action.url} style={styles.button}>
                  {action.label}
                </a>
              </p>
            ) : (
              <br />
            )}
            {code ? <Code value={code} alone={!action} /> : null}
            <p style={styles.note}>{unexpected}</p>
            {action && (
              <p style={styles.note}>
                Le bouton ne marche pas ?{' '}
                <a href={action.url} style={styles.link}>
                  {action.url}
                </a>
              </p>
            )}
          </Row>
          <Row style={styles.footer}>
            <a href={APP_URL} style={styles.link}>
              {APP_NAME}
            </a>
          </Row>
        </Table>
      </body>
    </html>
  )
}

/** `alone`: the email has no button, only this code. */
function Code({ value, alone }: { value: string; alone: boolean }) {
  return (
    <Table>
      <Row style={styles.codeBox}>
        {!alone && <p style={styles.caption}>Ou entrez ce code :</p>}
        <p style={styles.code}>{value}</p>
        <p style={styles.caption}>Valable 15 minutes.</p>
      </Row>
    </Table>
  )
}

interface BoxProps {
  children: ReactNode
  style?: React.CSSProperties
}

function Table({ children, style }: BoxProps) {
  return (
    <table
      role="presentation"
      align="center"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={style}
    >
      <tbody>{children}</tbody>
    </table>
  )
}

function Row({ children, style }: BoxProps) {
  return (
    <tr>
      <td style={style}>{children}</td>
    </tr>
  )
}

export const styles = {
  body: {
    backgroundColor: t.background,
    fontFamily: t.fontFamily,
    margin: 0,
    padding: '40px 0',
  },
  preview: { display: 'none', maxHeight: 0, overflow: 'hidden' },
  container: { margin: '0 auto', maxWidth: '520px' },
  header: {
    backgroundColor: t.card,
    borderRadius: `${t.radius} ${t.radius} 0 0`,
    borderTop: `4px solid ${t.primary}`,
    padding: '28px 32px 0',
    textAlign: 'center',
  },
  logo: { display: 'block', margin: '0 auto' },
  content: {
    backgroundColor: t.card,
    borderRadius: `0 0 ${t.radius} ${t.radius}`,
    padding: '28px 32px 32px',
  },
  title: {
    color: t.foreground,
    fontSize: '22px',
    fontWeight: '700',
    lineHeight: '1.3',
    margin: 0,
    textAlign: 'center',
  },
  text: {
    color: t.foreground,
    fontSize: '15px',
    lineHeight: '1.5',
    margin: '12px 0 0',
    textAlign: 'center',
  },
  action: { margin: '28px 0', textAlign: 'center' },
  button: {
    backgroundColor: t.primary,
    borderRadius: t.radius,
    color: t.primaryFg,
    display: 'inline-block',
    fontSize: '15px',
    fontWeight: '600',
    padding: '14px 32px',
    textDecoration: 'none',
  },
  codeBox: {
    backgroundColor: t.background,
    borderRadius: t.radius,
    padding: '16px',
    textAlign: 'center',
  },
  caption: {
    color: t.mutedFg,
    fontSize: '13px',
    lineHeight: '1.6',
    margin: 0,
  },
  code: {
    color: t.foreground,
    fontSize: '32px',
    fontWeight: '700',
    letterSpacing: '8px',
    lineHeight: '1.3',
    margin: '8px 0',
    // Balances the space that follows the last digit.
    paddingLeft: '8px',
  },
  note: {
    color: t.mutedFg,
    fontSize: '13px',
    lineHeight: '1.6',
    margin: '20px 0 0',
    wordBreak: 'break-word',
  },
  link: { color: t.primary, textDecoration: 'underline' },
  footer: { fontSize: '12px', padding: '20px', textAlign: 'center' },
} satisfies Record<string, React.CSSProperties>
