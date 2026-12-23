import { createTransport } from 'nodemailer'
import { describe, expect, it, vi } from 'vitest'
import { EmailService } from './email.service'

vi.mock('nodemailer', () => {
  const sendMail = vi.fn()
  return { createTransport: () => ({ sendMail }) }
})

const LINK = 'http://localhost:3000/page?token=abc'

describe('EmailService', () => {
  const service = new EmailService()
  const { sendMail } = createTransport() as unknown as {
    sendMail: ReturnType<typeof vi.fn>
  }

  it.each([
    ['sendEmailVerification', 'Confirmez votre email'],
    ['sendPasswordReset', 'Nouveau mot de passe'],
  ] as const)('%s carries the link and the code', async (method, subject) => {
    await service[method]('ada@temply.test', LINK, '123456')
    const mail = sendMail.mock.lastCall?.[0] as Record<string, string>
    expect(mail).toMatchObject({ to: 'ada@temply.test', subject })
    expect(mail['html']).toContain(`href="${LINK}"`)
    for (const body of [mail['html'], mail['text']]) {
      expect(body).toContain('123456')
      expect(body).toContain(LINK)
    }
  })

  it('sends a notification, with the way to choose them', async () => {
    const title = 'Nouvelle connexion'
    await service.sendNotification('ada@temply.test', {
      title,
      body: 'Safari · Mac',
      url: LINK,
    })
    const { subject, html } = sendMail.mock.lastCall?.[0] as Record<
      string,
      string
    >
    expect(subject).toBe(title)
    expect(html).toContain('Safari · Mac')
    expect(html).toContain(`href="${LINK}"`)
    expect(html).toContain('/notifications"')
    expect(html).not.toContain('entrez ce code')
  })
})
