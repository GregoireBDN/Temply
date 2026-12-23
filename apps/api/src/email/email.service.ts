import { Injectable } from '@nestjs/common'
import * as nodemailer from 'nodemailer'
import { render, toPlainText } from '@react-email/render'
import type { ReactElement } from 'react'
import { env } from '#/config/env'
import { ConfirmationEmail } from './templates/confirmation'
import {
  NotificationEmail,
  type NotificationEmailProps,
} from './templates/notification'
import { ResetPasswordEmail } from './templates/reset-password'
import { VerifyEmail } from './templates/verify-email'

@Injectable()
export class EmailService {
  private transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
      : undefined,
  })

  /**
   * Verify the SMTP connection/credentials without sending mail. Used by the
   * health check to surface a broken mail pipeline.
   */
  async verifyConnection(): Promise<void> {
    await this.transporter.verify()
  }

  sendEmailVerification(to: string, verifyUrl: string, code: string) {
    return this.send(
      to,
      'Confirmez votre email',
      VerifyEmail({ verifyUrl, code }),
    )
  }

  sendPasswordReset(to: string, resetUrl: string, code: string) {
    return this.send(
      to,
      'Nouveau mot de passe',
      ResetPasswordEmail({ resetUrl, code }),
    )
  }

  sendConfirmation(to: string, code: string) {
    return this.send(to, 'Votre code', ConfirmationEmail({ code }))
  }

  sendNotification(to: string, notification: NotificationEmailProps) {
    return this.send(to, notification.title, NotificationEmail(notification))
  }

  /** The text version is for mail apps without HTML, and for spam filters. */
  private async send(
    to: string,
    subject: string,
    body: ReactElement,
  ): Promise<void> {
    const html = await render(body)
    await this.transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
      text: toPlainText(html),
    })
  }
}
