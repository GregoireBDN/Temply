import { Injectable } from '@nestjs/common'
import * as crypto from 'node:crypto'
import { eq, lt } from 'drizzle-orm'
import { attemptsTable as attempts } from '#/auth/auth.schema'
import { RetryLaterException } from '#/common/filters/retry-later.exception'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import { AUTH_ERRORS } from './auth.constants'

const SECOND_MS = 1000
/** Tries that never wait. */
const FREE = 4
/** From this one, a quarter of an hour after each. */
const LOCK_AT = 10
const FIRST_WAIT_MS = 15 * SECOND_MS
const LOCK_MS = 15 * 60 * SECOND_MS
/** A day without a try starts the count again. */
const WINDOW_MS = 24 * 60 * 60 * SECOND_MS

/** What is being guessed: the password of an address, the code of an account. */
export type Guessed = 'password' | 'second-step'

/** How long the next try waits after try number `n`: 15 s, 30 s, 1 min… */
export function waitAfter(n: number): number {
  if (n <= FREE) return 0
  return n >= LOCK_AT ? LOCK_MS : FIRST_WAIT_MS * 2 ** (n - FREE - 1)
}

/**
 * Slows down guesses against one account, whatever address they come from: the
 * limit per IP does nothing against a thousand of them. An unknown email counts
 * like a known one, so a refusal never tells who has an account.
 */
@Injectable()
export class AttemptsService {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Counts a try before it is judged, or refuses it (429). The row is locked
   * meanwhile, so tries sent together take their turn.
   */
  async count(guessed: Guessed, subject: string): Promise<void> {
    const key = this.key(guessed, subject)
    const waitMs = await this.db.db.transaction(async (tx) => {
      await tx
        .delete(attempts)
        .where(lt(attempts.lastAt, new Date(Date.now() - WINDOW_MS)))
      // Changes nothing when the row is there, but locks it and gives it back:
      // a success may be deleting it at the same moment.
      const [row] = await tx
        .insert(attempts)
        .values({ key, lastAt: new Date() })
        .onConflictDoUpdate({ target: attempts.key, set: { key } })
        .returning()
      // Read once the row is ours: a try made meanwhile must be in the past.
      const now = Date.now()
      const left = row.lastAt.getTime() + waitAfter(row.count) - now
      if (left > 0) return left
      await tx
        .update(attempts)
        .set({ count: row.count + 1, lastAt: new Date(now) })
        .where(eq(attempts.key, key))
      return 0
    })
    if (waitMs > 0)
      throw new RetryLaterException(
        AUTH_ERRORS.TOO_MANY_ATTEMPTS,
        Math.ceil(waitMs / SECOND_MS),
      )
  }

  /** After a success, or a new password. */
  async clear(guessed: Guessed, subject: string): Promise<void> {
    await this.db.db
      .delete(attempts)
      .where(eq(attempts.key, this.key(guessed, subject)))
  }

  /** Keyed: the table never tells which addresses were tried. */
  private key(guessed: Guessed, subject: string): string {
    return crypto
      .createHmac('sha256', env.JWT_SECRET)
      .update(`${guessed}:${subject.trim().toLowerCase()}`)
      .digest('hex')
  }
}
