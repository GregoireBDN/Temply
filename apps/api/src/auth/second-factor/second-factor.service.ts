import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { and, eq, isNotNull, isNull, lt } from 'drizzle-orm'
import { AccountEvents } from '#/auth/account-events'
import { AttemptsService } from '#/auth/attempts.service'
import { AUTH_ERRORS, SECOND_STEP_TTL_SECONDS } from '#/auth/auth.constants'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import { usersTable } from '#/database/schema'
import { hashRecoveryCode, newRecoveryCodes } from './recovery-codes'
import { seal, unseal } from './secret-box'
import {
  recoveryCodesTable as recovery,
  totpFactorsTable as factors,
} from './second-factor.schema'
import type { SecondFactorDto, TotpSetupDto } from './second-factor.dto'
import { matchTotp, newTotpSecret, otpauthUri } from './totp'

/** The database, or a transaction of it. */
type Writer = Pick<DatabaseService['db'], 'insert' | 'delete'>

/** Its own key: what the password step gives is never an access token. */
const CHALLENGE_SECRET = `${env.JWT_SECRET}:second-step`

/**
 * The optional second step of a password sign-in: a code of an authenticator
 * app, or a recovery code. Google, Apple and passkeys skip it, they already
 * check more than a password.
 */
@Injectable()
export class SecondFactorService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
    private readonly attempts: AttemptsService,
    private readonly events: AccountEvents,
  ) {}

  /** After the right password: what to give back with the code, or nothing. */
  async challenge(userId: string): Promise<string | null> {
    if (!(await this.confirmedApp(userId))) return null
    return this.jwt.sign(
      { sub: userId },
      { secret: CHALLENGE_SECRET, expiresIn: SECOND_STEP_TTL_SECONDS },
    )
  }

  /** The account whose password, then code, were right. */
  async pass(challenge: string, code: string): Promise<string> {
    const userId = this.readChallenge(challenge)
    await this.attempts.count('second-step', userId)
    const digits = code.replace(/\s/g, '')
    const accepted = /^\d{6}$/.test(digits)
      ? await this.useAppCode(userId, digits)
      : await this.useRecoveryCode(userId, code)
    if (!accepted) throw new BadRequestException(AUTH_ERRORS.INVALID_CODE)
    await this.attempts.clear('second-step', userId)
    return userId
  }

  async status(userId: string): Promise<SecondFactorDto> {
    const enabled = (await this.confirmedApp(userId)) !== undefined
    const recoveryCodesLeft = await this.db.db.$count(
      recovery,
      and(eq(recovery.userId, userId), isNull(recovery.usedAt)),
    )
    return { enabled, recoveryCodesLeft }
  }

  /** A new secret to show; the app in use keeps working until this one is confirmed. */
  async setUp(userId: string): Promise<TotpSetupDto> {
    const [user] = await this.db.db
      .select({ email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
    if (!user) throw new UnauthorizedException()
    const secret = newTotpSecret()
    await this.db.db.transaction(async (tx) => {
      await tx
        .delete(factors)
        .where(and(eq(factors.userId, userId), isNull(factors.confirmedAt)))
      await tx.insert(factors).values({ userId, secret: seal(secret) })
    })
    return { secret, uri: otpauthUri(secret, user.email) }
  }

  /** The first code of the new app turns it on, with a new set of recovery codes. */
  async turnOn(userId: string, code: string): Promise<string[]> {
    const now = new Date()
    const codes = await this.db.db.transaction(async (tx) => {
      const [pending] = await tx
        .select()
        .from(factors)
        .where(and(eq(factors.userId, userId), isNull(factors.confirmedAt)))
      if (!pending) throw new BadRequestException(AUTH_ERRORS.NO_PENDING_TOTP)
      const secret = unseal(pending.secret)
      const step = secret
        ? matchTotp(secret, code, { now, lastUsedStep: null })
        : null
      if (step === null) throw new BadRequestException(AUTH_ERRORS.INVALID_CODE)

      await tx
        .delete(factors)
        .where(and(eq(factors.userId, userId), isNotNull(factors.confirmedAt)))
      await tx
        .update(factors)
        .set({ confirmedAt: now, lastUsedStep: step })
        .where(eq(factors.id, pending.id))
      return this.replaceRecoveryCodes(tx, userId)
    })
    await this.events.emit(userId, { type: 'second_step_on' })
    return codes
  }

  async turnOff(userId: string): Promise<void> {
    const wasOn = (await this.confirmedApp(userId)) !== undefined
    await this.db.db.transaction(async (tx) => {
      await tx.delete(factors).where(eq(factors.userId, userId))
      await tx.delete(recovery).where(eq(recovery.userId, userId))
    })
    if (wasOn) await this.events.emit(userId, { type: 'second_step_off' })
  }

  /** A new set; the old codes stop working. */
  async renewRecoveryCodes(userId: string): Promise<string[]> {
    if (!(await this.confirmedApp(userId)))
      throw new BadRequestException(AUTH_ERRORS.NO_PENDING_TOTP)
    return this.db.db.transaction((tx) => this.replaceRecoveryCodes(tx, userId))
  }

  private readChallenge(challenge: string): string {
    try {
      const options = { secret: CHALLENGE_SECRET }
      return this.jwt.verify<{ sub: string }>(challenge, options).sub
    } catch {
      throw new UnauthorizedException(AUTH_ERRORS.SECOND_STEP_EXPIRED)
    }
  }

  private async confirmedApp(userId: string) {
    const [app] = await this.db.db
      .select()
      .from(factors)
      .where(and(eq(factors.userId, userId), isNotNull(factors.confirmedAt)))
    return app
  }

  /** Moves the last used step forward: of two requests with one code, one passes. */
  private async useAppCode(userId: string, code: string): Promise<boolean> {
    const app = await this.confirmedApp(userId)
    const secret = app && unseal(app.secret)
    if (!secret) return false
    const step = matchTotp(secret, code, {
      now: new Date(),
      lastUsedStep: app.lastUsedStep,
    })
    if (step === null) return false
    const used = await this.db.db
      .update(factors)
      .set({ lastUsedStep: step })
      .where(and(eq(factors.id, app.id), lt(factors.lastUsedStep, step)))
      .returning({ id: factors.id })
    return used.length > 0
  }

  private async useRecoveryCode(
    userId: string,
    code: string,
  ): Promise<boolean> {
    const used = await this.db.db
      .update(recovery)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(recovery.userId, userId),
          eq(recovery.codeHash, hashRecoveryCode(code)),
          isNull(recovery.usedAt),
        ),
      )
      .returning({ id: recovery.id })
    return used.length > 0
  }

  private async replaceRecoveryCodes(
    tx: Writer,
    userId: string,
  ): Promise<string[]> {
    const codes = newRecoveryCodes()
    await tx.delete(recovery).where(eq(recovery.userId, userId))
    await tx
      .insert(recovery)
      .values(codes.map((c) => ({ userId, codeHash: hashRecoveryCode(c) })))
    return codes
  }
}
