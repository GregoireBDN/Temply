import { Injectable } from '@nestjs/common'
import * as crypto from 'node:crypto'
import { and, desc, eq, gt, inArray, isNull, lt, sql } from 'drizzle-orm'
import { DatabaseService } from '#/database/database.service'
import { env } from '#/config/env'
import {
  confirmationTokensTable,
  emailVerificationTokensTable,
  passwordResetTokensTable,
} from '#/auth/auth.schema'
import {
  CODE_LENGTH,
  CODE_MAX_ATTEMPTS,
  CODE_MAX_DAILY_ATTEMPTS,
  CODE_TTL_MS,
  EMAIL_VERIFICATION_TTL_MS,
  PASSWORD_RESET_TTL_MS,
} from './auth.constants'

const PURPOSES = {
  verification: {
    table: emailVerificationTokensTable,
    ttl: EMAIL_VERIFICATION_TTL_MS,
  },
  reset: { table: passwordResetTokensTable, ttl: PASSWORD_RESET_TTL_MS },
  confirmation: { table: confirmationTokensTable, ttl: CODE_TTL_MS },
} as const

export type EmailTokenPurpose = keyof typeof PURPOSES

/**
 * The secrets sent by email: a link and a 6-digit code for the same action.
 * A million codes is few, so a code is short-lived, belongs to one account, and
 * its tries are counted before it is compared.
 */
@Injectable()
export class EmailTokensService {
  constructor(private readonly db: DatabaseService) {}

  async issue(purpose: EmailTokenPurpose, userId: string) {
    const token = crypto.randomBytes(32).toString('hex')
    const code = crypto
      .randomInt(10 ** CODE_LENGTH)
      .toString()
      .padStart(CODE_LENGTH, '0')
    const { table, ttl } = PURPOSES[purpose]
    await this.db.db.insert(table).values({
      userId,
      tokenHash: this.hashToken(token),
      expiresAt: new Date(Date.now() + ttl),
      codeHash: this.hashCode(purpose, userId, code),
      codeExpiresAt: new Date(Date.now() + CODE_TTL_MS),
    })
    return { token, code }
  }

  /** Uses up a link; gives its account, or nothing when it is not valid. */
  async useLink(
    purpose: EmailTokenPurpose,
    token: string,
  ): Promise<string | undefined> {
    const { table } = PURPOSES[purpose]
    const [used] = await this.db.db
      .update(table)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(table.tokenHash, this.hashToken(token)),
          isNull(table.usedAt),
          gt(table.expiresAt, new Date()),
        ),
      )
      .returning({ userId: table.userId })
    if (used) await this.useUp(purpose, used.userId)
    return used?.userId
  }

  /** Uses up the last code sent to this account; false when it is not the right one. */
  async useCode(
    purpose: EmailTokenPurpose,
    userId: string,
    code: string,
  ): Promise<boolean> {
    const { table } = PURPOSES[purpose]
    const attempt = await this.countAttempt(purpose, userId)
    if (!attempt?.codeHash) return false

    const matches = crypto.timingSafeEqual(
      Buffer.from(attempt.codeHash),
      Buffer.from(this.hashCode(purpose, userId, code)),
    )
    if (!matches) return false

    const used = await this.db.db
      .update(table)
      .set({ usedAt: new Date() })
      .where(and(eq(table.id, attempt.id), isNull(table.usedAt)))
      .returning({ id: table.id })
    if (used.length === 0) return false
    await this.useUp(purpose, userId)
    return true
  }

  /**
   * Counts a try in the same statement that checks one is left, so parallel
   * requests cannot get more tries than allowed.
   */
  private async countAttempt(purpose: EmailTokenPurpose, userId: string) {
    const { table } = PURPOSES[purpose]
    const latest = this.db.db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.userId, userId))
      .orderBy(desc(table.createdAt))
      .limit(1)
    const lastDay = this.db.db
      .select({ total: sql`coalesce(sum(${table.codeAttempts}), 0)` })
      .from(table)
      .where(
        and(
          eq(table.userId, userId),
          gt(table.createdAt, sql`now() - interval '24 hours'`),
        ),
      )
    const [attempt] = await this.db.db
      .update(table)
      .set({ codeAttempts: sql`${table.codeAttempts} + 1` })
      .where(
        and(
          inArray(table.id, latest),
          isNull(table.usedAt),
          gt(table.codeExpiresAt, new Date()),
          lt(table.codeAttempts, CODE_MAX_ATTEMPTS),
          sql`(${lastDay}) < ${CODE_MAX_DAILY_ATTEMPTS}`,
        ),
      )
      .returning({ id: table.id, codeHash: table.codeHash })
    return attempt
  }

  /** The action is done: the other emails sent for it stop working. */
  private async useUp(
    purpose: EmailTokenPurpose,
    userId: string,
  ): Promise<void> {
    const { table } = PURPOSES[purpose]
    await this.db.db
      .update(table)
      .set({ usedAt: new Date() })
      .where(and(eq(table.userId, userId), isNull(table.usedAt)))
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex')
  }

  /** Keyed: with a plain hash, a leaked database would give every code away. */
  private hashCode(
    purpose: EmailTokenPurpose,
    userId: string,
    code: string,
  ): string {
    return crypto
      .createHmac('sha256', env.JWT_SECRET)
      .update(`${purpose}:${userId}:${code}`)
      .digest('hex')
  }
}
