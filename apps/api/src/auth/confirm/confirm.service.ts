import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { AttemptsService } from '#/auth/attempts.service'
import { AUTH_ERRORS } from '#/auth/auth.constants'
import { EmailTokensService } from '#/auth/email-tokens.service'
import type { SessionUser } from '#/auth/guards/jwt.guard'
import { SessionsService } from '#/auth/sessions.service'
import { DatabaseService } from '#/database/database.service'
import { EmailService } from '#/email'
import { usersTable } from '#/database/schema'

/** « Is it still you? », before what `ConfirmedGuard` protects. */
@Injectable()
export class ConfirmService {
  constructor(
    private readonly db: DatabaseService,
    private readonly sessions: SessionsService,
    private readonly attempts: AttemptsService,
    private readonly codes: EmailTokensService,
    private readonly email: EmailService,
  ) {}

  async hasPassword({ sub }: SessionUser): Promise<boolean> {
    return (await this.account(sub)).passwordHash !== null
  }

  async withPassword(session: SessionUser, password: string): Promise<void> {
    const { email, passwordHash } = await this.account(session.sub)
    // The same count as the sign-in: one password, one number of tries.
    await this.attempts.count('password', email)
    if (!passwordHash || !(await bcrypt.compare(password, passwordHash)))
      throw new BadRequestException(AUTH_ERRORS.INVALID_CREDENTIALS)
    await this.attempts.clear('password', email)
    await this.sessions.confirm(session)
  }

  async sendCode({ sub }: SessionUser): Promise<void> {
    const { email } = await this.account(sub)
    const { code } = await this.codes.issue('confirmation', sub)
    await this.email.sendConfirmation(email, code)
  }

  async withCode(session: SessionUser, code: string): Promise<void> {
    if (!(await this.codes.useCode('confirmation', session.sub, code)))
      throw new BadRequestException(AUTH_ERRORS.INVALID_CODE)
    await this.sessions.confirm(session)
  }

  private async account(userId: string) {
    const [user] = await this.db.db
      .select({
        email: usersTable.email,
        passwordHash: usersTable.passwordHash,
      })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
    if (!user) throw new UnauthorizedException()
    return user
  }
}
