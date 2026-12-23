import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { AnalyticsService } from '#/analytics'
import { DatabaseService } from '#/database/database.service'
import { AttemptsService } from '#/auth/attempts.service'
import { AccountEmailsService } from '#/auth/account-emails.service'
import type { SecondStepDto } from '#/auth/second-factor/second-factor.dto'
import { SecondFactorService } from '#/auth/second-factor/second-factor.service'
import { SessionsService } from '#/auth/sessions.service'
import type { SessionTokens } from '#/auth/sessions.service'
import { publicUserColumns, usersTable } from '#/user/user.schema'
import { AUTH_ERRORS, BCRYPT_SALT_ROUNDS } from './auth.constants'
import type { LoginDto, RegisterDto } from './dto/auth.dto'

/** A session, or what the second step needs. */
type SignIn = { session: SessionTokens } | { challenge: string }

/** Compared when there is no password, so the answer takes as long either way. */
const NO_PASSWORD_HASH = bcrypt.hashSync('', BCRYPT_SALT_ROUNDS)

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly sessions: SessionsService,
    private readonly accountEmails: AccountEmailsService,
    private readonly analytics: AnalyticsService,
    private readonly attempts: AttemptsService,
    private readonly secondFactor: SecondFactorService,
  ) {}

  async register(
    dto: RegisterDto,
    device: string | null,
  ): Promise<SessionTokens> {
    const [existing] = await this.db.db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, dto.email))
    if (existing) throw new ConflictException(AUTH_ERRORS.EMAIL_IN_USE)

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS)
    const [user] = await this.db.db
      .insert(usersTable)
      .values({ email: dto.email, name: dto.name, passwordHash })
      .returning()

    await this.accountEmails.welcome(user)
    this.analytics.capture(user.id, 'user_signed_up', { method: 'password' })
    return this.sessions.start(user.id, device)
  }

  /** Too many tries on one address wait, whoever sends them. */
  async login(dto: LoginDto, device: string | null): Promise<SignIn> {
    await this.attempts.count('password', dto.email)
    const [user] = await this.db.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, dto.email))
    // One answer for every refusal: never says which emails have an account.
    const valid = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? NO_PASSWORD_HASH,
    )
    if (!user?.passwordHash || !valid)
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS)

    await this.attempts.clear('password', dto.email)
    const challenge = await this.secondFactor.challenge(user.id)
    if (challenge) return { challenge }
    return { session: await this.open(user.id, device) }
  }

  /** After `login` answered with a challenge: the code finishes the sign-in. */
  async secondStep(
    { challenge, code }: SecondStepDto,
    device: string | null,
  ): Promise<SessionTokens> {
    return this.open(await this.secondFactor.pass(challenge, code), device)
  }

  private open(userId: string, device: string | null): Promise<SessionTokens> {
    this.analytics.capture(userId, 'user_logged_in', { method: 'password' })
    return this.sessions.start(userId, device)
  }

  async getUser(userId: string) {
    const [user] = await this.db.db
      .select(publicUserColumns)
      .from(usersTable)
      .where(eq(usersTable.id, userId))
    return user
  }
}
