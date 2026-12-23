import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as crypto from 'node:crypto'
import { and, eq, gt, isNull, ne, sql } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import { AccountEvents } from '#/auth/account-events'
import { refreshTokensTable as tokens } from '#/auth/auth.schema'
import type { RefreshToken, RevokedReason } from '#/auth/auth.schema'
import { DatabaseService } from '#/database/database.service'
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTH_ERRORS,
  CONFIRMED_FOR_MS,
  REFRESH_GRACE_MS,
  REFRESH_TOKEN_TTL_MS,
} from './auth.constants'
import type { SessionUser } from './guards/jwt.guard'
import type { SessionDto } from './dto/session.dto'

/** A freshly minted access token + refresh token pair for one session. */
export interface SessionTokens {
  accessToken: string
  refreshToken: string
}

type Family = Pick<
  RefreshToken,
  'userId' | 'familyId' | 'device' | 'parentId' | 'confirmedAt'
>

/**
 * The sessions: one per sign-in, a family of refresh tokens where each renews
 * the previous one. Only hashes are stored, so a database leak cannot be
 * replayed.
 */
/** The database, or a transaction of it. */
type Writer = Pick<DatabaseService['db'], 'update'>

@Injectable()
export class SessionsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
    private readonly events: AccountEvents,
  ) {}

  async start(userId: string, device: string | null): Promise<SessionTokens> {
    const isNew = await this.isNewDevice(userId, device)
    const familyId = crypto.randomUUID()
    const issued = await this.issue({
      userId,
      familyId,
      device,
      parentId: null,
      confirmedAt: new Date(),
    })
    if (isNew) await this.events.emit(userId, { type: 'new_sign_in', device })
    return issued
  }

  /** Never seen on this account, which has been used elsewhere before. */
  private async isNewDevice(
    userId: string,
    device: string | null,
  ): Promise<boolean> {
    const [seen] = await this.db.db
      .select({
        any: sql<boolean>`count(*) > 0`,
        here: sql<boolean>`coalesce(bool_or(${tokens.device} is not distinct from ${device}), false)`,
      })
      .from(tokens)
      .where(eq(tokens.userId, userId))
    return seen.any && !seen.here
  }

  /** The person of this session just proved who they are again. */
  async confirm({ sub, sid }: SessionUser): Promise<void> {
    if (!sid) throw this.refused()
    await this.db.db
      .update(tokens)
      .set({ confirmedAt: new Date() })
      .where(and(eq(tokens.userId, sub), eq(tokens.familyId, sid)))
  }

  /** Signed in, or confirmed, in the last minutes. */
  async isConfirmed({ sub, sid }: SessionUser): Promise<boolean> {
    if (!sid) return false
    const [recent] = await this.db.db
      .select({ id: tokens.id })
      .from(tokens)
      .where(
        and(
          eq(tokens.userId, sub),
          eq(tokens.familyId, sid),
          isNull(tokens.revokedAt),
          gt(tokens.confirmedAt, new Date(Date.now() - CONFIRMED_FOR_MS)),
        ),
      )
      .limit(1)
    return recent !== undefined
  }

  /**
   * Trades a refresh token for a new pair. A token presented twice is a theft,
   * and ends the session, unless it comes back within a minute and nothing it
   * gave was used: then the answer was lost (network cut, app suspended by
   * iOS), and it gets another pair.
   */
  async rotate(token: string): Promise<SessionTokens> {
    const [record] = await this.db.db
      .select()
      .from(tokens)
      .where(eq(tokens.tokenHash, this.hash(token)))
    if (!record || record.expiresAt < new Date()) throw this.refused()

    // Of two requests racing with one token, only one revokes it here.
    const first = await this.revoke('rotated', eq(tokens.id, record.id))
    if (first === 0 && !(await this.answerWasLost(record.id))) {
      await this.revoke('reuse', eq(tokens.familyId, record.familyId))
      throw this.refused()
    }
    // The phone kept this token: the twin given to a lost answer is dropped.
    if (first > 0 && record.parentId)
      await this.revoke('superseded', eq(tokens.parentId, record.parentId))
    return this.issue({ ...record, parentId: record.id })
  }

  /** Renewed less than a minute ago, and none of its successors was used. */
  private async answerWasLost(id: string): Promise<boolean> {
    const [record] = await this.db.db
      .select()
      .from(tokens)
      .where(eq(tokens.id, id))
    const recent =
      record?.revokedReason === 'rotated' &&
      record.revokedAt !== null &&
      Date.now() - record.revokedAt.getTime() < REFRESH_GRACE_MS
    if (!recent) return false
    const [used] = await this.db.db
      .select({ id: tokens.id })
      .from(tokens)
      .where(and(eq(tokens.parentId, id), sql`${tokens.revokedAt} is not null`))
      .limit(1)
    return !used
  }

  /** Signs out the session behind this refresh token, if any. */
  async endByToken(token: string | undefined): Promise<void> {
    if (!token) return
    const [record] = await this.db.db
      .select({ familyId: tokens.familyId })
      .from(tokens)
      .where(eq(tokens.tokenHash, this.hash(token)))
    if (record) await this.revoke('ended', eq(tokens.familyId, record.familyId))
  }

  /** The user's open sessions: this one first, then the last used. */
  async list(userId: string, currentId?: string): Promise<SessionDto[]> {
    const lastUsedAt = sql`max(${tokens.createdAt})`.mapWith(tokens.createdAt)
    const rows = await this.db.db
      .select({
        id: tokens.familyId,
        device: sql<string | null>`max(${tokens.device})`,
        signedInAt: sql`min(${tokens.createdAt})`.mapWith(tokens.createdAt),
        lastUsedAt,
      })
      .from(tokens)
      .where(eq(tokens.userId, userId))
      .groupBy(tokens.familyId)
      .having(
        sql`bool_or(${and(isNull(tokens.revokedAt), gt(tokens.expiresAt, new Date()))})`,
      )
      .orderBy(sql`${lastUsedAt} desc`)
    return rows
      .map((row) => ({ ...row, current: row.id === currentId }))
      .sort((a, b) => Number(b.current) - Number(a.current))
  }

  async end(userId: string, id: string): Promise<void> {
    const ended = await this.revoke(
      'ended',
      and(eq(tokens.userId, userId), eq(tokens.familyId, id)),
    )
    if (ended === 0) throw new NotFoundException(AUTH_ERRORS.SESSION_NOT_FOUND)
  }

  async endOthers(userId: string, currentId: string): Promise<void> {
    await this.revoke(
      'ended',
      and(eq(tokens.userId, userId), ne(tokens.familyId, currentId)),
    )
  }

  /**
   * Signs out every device, in the caller's transaction: a password change or a
   * takeover of the account must not leave a session behind if it fails halfway.
   */
  async endAll(userId: string, tx: Writer): Promise<void> {
    await this.revoke('ended', eq(tokens.userId, userId), tx)
  }

  /** Revokes the matching tokens still valid; returns how many there were. */
  private async revoke(
    revokedReason: RevokedReason,
    where: SQL | undefined,
    db: Writer = this.db.db,
  ): Promise<number> {
    const revoked = await db
      .update(tokens)
      .set({ revokedAt: new Date(), revokedReason })
      .where(and(where, isNull(tokens.revokedAt)))
      .returning({ id: tokens.id })
    return revoked.length
  }

  private async issue(family: Family): Promise<SessionTokens> {
    const { userId, familyId } = family
    const refreshToken = crypto.randomBytes(32).toString('hex')
    await this.db.db.insert(tokens).values({
      userId,
      familyId,
      device: family.device,
      parentId: family.parentId,
      confirmedAt: family.confirmedAt,
      tokenHash: this.hash(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    })
    const accessToken = this.jwt.sign(
      { sub: userId, sid: familyId },
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS },
    )
    return { accessToken, refreshToken }
  }

  private hash(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex')
  }

  private refused(): UnauthorizedException {
    return new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN)
  }
}
