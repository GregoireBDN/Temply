import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { usersTable } from '#/database/schema'
import { AccountEvents } from '#/auth/account-events'
import { AttemptsService } from '#/auth/attempts.service'
import { EmailTokensService } from '#/auth/email-tokens.service'
import { SessionsService } from '#/auth/sessions.service'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import { EmailService } from '#/email'
import { AUTH_ERRORS, BCRYPT_SALT_ROUNDS } from './auth.constants'
import type { ForgotPasswordDto, ResetPasswordCodeDto } from './dto/auth.dto'

/** What an account does through its mailbox: confirm the address, change a lost password. */
@Injectable()
export class AccountEmailsService {
  private readonly logger = new Logger(AccountEmailsService.name)

  constructor(
    private readonly db: DatabaseService,
    private readonly tokens: EmailTokensService,
    private readonly sessions: SessionsService,
    private readonly email: EmailService,
    private readonly events: AccountEvents,
    private readonly attempts: AttemptsService,
  ) {}

  /** An email that cannot leave is logged: it must not undo what was asked. */
  private async attempt(send: () => Promise<void>): Promise<void> {
    try {
      await send()
    } catch (error) {
      this.logger.error(`Email not sent: ${(error as Error).message}`)
    }
  }

  /** After a sign-up: the account exists, and the email can be asked again. */
  async welcome(user: { id: string; email: string }): Promise<void> {
    await this.attempt(() => this.sendVerification(user))
  }

  async sendVerification(user: { id: string; email: string }): Promise<void> {
    const { token, code } = await this.tokens.issue('verification', user.id)
    const verifyUrl = `${env.APP_URL}/verify-email?token=${token}`
    await this.email.sendEmailVerification(user.email, verifyUrl, code)
  }

  async resendVerification(userId: string): Promise<void> {
    const [user] = await this.db.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))

    if (!user) throw new UnauthorizedException(AUTH_ERRORS.USER_NOT_FOUND)
    if (user.emailVerifiedAt) {
      throw new BadRequestException(AUTH_ERRORS.EMAIL_ALREADY_VERIFIED)
    }

    await this.sendVerification(user)
  }

  async verifyEmail(token: string): Promise<void> {
    const userId = await this.tokens.useLink('verification', token)
    if (!userId)
      throw new BadRequestException(AUTH_ERRORS.INVALID_VERIFICATION_LINK)
    await this.markVerified(userId)
  }

  async verifyEmailWithCode(userId: string, code: string): Promise<void> {
    const valid = await this.tokens.useCode('verification', userId, code)
    if (!valid) throw new BadRequestException(AUTH_ERRORS.INVALID_CODE)
    await this.markVerified(userId)
  }

  private async markVerified(userId: string): Promise<void> {
    await this.db.db
      .update(usersTable)
      .set({ emailVerifiedAt: new Date() })
      .where(eq(usersTable.id, userId))
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.findPasswordUser(dto.email)
    if (!user) return

    const { token, code } = await this.tokens.issue('reset', user.id)
    const resetUrl = `${env.APP_URL}/reset-password?token=${token}`
    // Same answer with or without an account, even when emails are down.
    await this.attempt(() =>
      this.email.sendPasswordReset(user.email, resetUrl, code),
    )
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const userId = await this.tokens.useLink('reset', token)
    if (!userId) throw new BadRequestException(AUTH_ERRORS.INVALID_RESET_TOKEN)
    await this.changePassword(userId, password)
  }

  /** Same answer for an unknown email and a wrong code: neither tells who has an account. */
  async resetPasswordWithCode(dto: ResetPasswordCodeDto): Promise<void> {
    const user = await this.findPasswordUser(dto.email)
    const valid =
      user && (await this.tokens.useCode('reset', user.id, dto.code))
    if (!valid) throw new BadRequestException(AUTH_ERRORS.INVALID_CODE)
    await this.changePassword(user.id, dto.password)
  }

  /** An account that signs in with Google or Apple only has no password to change. */
  private async findPasswordUser(email: string) {
    const [user] = await this.db.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
    return user?.passwordHash ? user : undefined
  }

  /** Every session ends: whoever knew the old password is signed out too. */
  private async changePassword(
    userId: string,
    password: string,
  ): Promise<void> {
    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
    const user = await this.db.db.transaction(async (tx) => {
      const [changed] = await tx
        .update(usersTable)
        .set({ passwordHash })
        .where(eq(usersTable.id, userId))
        .returning({ email: usersTable.email })
      await this.sessions.endAll(userId, tx)
      return changed
    })
    await this.attempts.clear('password', user.email)
    await this.events.emit(userId, { type: 'password_changed' })
  }
}
