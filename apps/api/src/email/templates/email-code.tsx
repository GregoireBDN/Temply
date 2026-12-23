import { Section, Text } from '@react-email/components'

import { emailTokens as t } from '#/email/tokens'

/** The code to type instead of opening the link, when the email is read elsewhere. */
export function EmailCode({ code }: { code: string }) {
  return (
    <Section style={section}>
      <Text style={caption}>Ou entrez ce code là où il vous est demandé :</Text>
      <Text style={digits}>{code}</Text>
      <Text style={caption}>
        Il est valable 15 minutes. Ne le donnez à personne.
      </Text>
    </Section>
  )
}

const section: React.CSSProperties = {
  backgroundColor: t.background,
  borderRadius: t.radius,
  padding: '16px',
  textAlign: 'center',
}

const caption: React.CSSProperties = {
  color: t.mutedFg,
  fontSize: '13px',
  lineHeight: '1.6',
  margin: 0,
}

const digits: React.CSSProperties = {
  color: t.foreground,
  fontSize: '32px',
  fontWeight: '700',
  letterSpacing: '8px',
  lineHeight: '1.3',
  margin: '8px 0',
  // Balances the space that follows the last digit.
  paddingLeft: '8px',
}
