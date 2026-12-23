import { JwtService } from '@nestjs/jwt'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { env } from '../config/env'
import { DatabaseService } from '../database/database.service'
import { usersTable } from '../user/user.schema'
import { AccountEvents } from './account-events'
import { REFRESH_GRACE_MS } from './auth.constants'
import { refreshTokensTable } from './auth.schema'
import { SessionsService } from './sessions.service'

/** Sessions on the real test database. */

const PHONE = 'App · iPhone'
const database = new DatabaseService()
const sessions = new SessionsService(
  database,
  new JwtService({ secret: env.JWT_SECRET }),
  new AccountEvents(),
)

describe('SessionsService', () => {
  const users: string[] = []
  const newUser = async () => {
    const [user] = await database.db
      .insert(usersTable)
      .values({ email: `${crypto.randomUUID()}@temply.test`, name: 'Sessions' })
      .returning()
    users.push(user.id)
    return user.id
  }
  let userId: string

  beforeAll(async () => {
    userId = await newUser()
  })
  afterAll(async () => {
    for (const id of users)
      await database.db.delete(usersTable).where(eq(usersTable.id, id))
    await database.onModuleDestroy()
  })

  it('stores only a hash of the refresh token', async () => {
    const id = await newUser()
    const { refreshToken } = await sessions.start(id, PHONE)
    const [row] = await database.db
      .select()
      .from(refreshTokensTable)
      .where(eq(refreshTokensTable.userId, id))
    expect(refreshToken).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.stringify(row)).not.toContain(refreshToken)
  })

  it('renews a session, again and again', async () => {
    let pair = await sessions.start(userId, PHONE)
    for (let i = 0; i < 3; i++) pair = await sessions.rotate(pair.refreshToken)
    expect(pair.accessToken).toBeTruthy()
  })

  it('refuses an unknown or expired token', async () => {
    const id = await newUser()
    const { refreshToken } = await sessions.start(id, null)
    await database.db
      .update(refreshTokensTable)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(refreshTokensTable.userId, id))
    await expect(sessions.rotate(refreshToken)).rejects.toThrow('expired')
    await expect(sessions.rotate('unknown')).rejects.toThrow('expired')
    expect(await sessions.list(id)).toEqual([])
  })

  it('keeps the session when the answer was lost', async () => {
    const { refreshToken } = await sessions.start(userId, PHONE)
    const lost = await sessions.rotate(refreshToken)
    const kept = await sessions.rotate(refreshToken)
    await sessions.rotate(kept.refreshToken)
    // The pair nobody received is dead: whoever shows it stole it.
    await expect(sessions.rotate(lost.refreshToken)).rejects.toThrow()
  })

  it('keeps the session when two requests renew it at once', async () => {
    const { refreshToken } = await sessions.start(userId, PHONE)
    const [, second] = await Promise.all([
      sessions.rotate(refreshToken),
      sessions.rotate(refreshToken),
    ])
    await sessions.rotate(second.refreshToken)
  })

  it('ends the session when a token already replaced comes back', async () => {
    const { refreshToken } = await sessions.start(userId, PHONE)
    const next = await sessions.rotate(refreshToken)
    const last = await sessions.rotate(next.refreshToken)
    await expect(sessions.rotate(refreshToken)).rejects.toThrow()
    await expect(sessions.rotate(last.refreshToken)).rejects.toThrow()
  })

  it('ends the session when a token comes back after the minute', async () => {
    const id = await newUser()
    const { refreshToken } = await sessions.start(id, PHONE)
    const next = await sessions.rotate(refreshToken)
    await database.db
      .update(refreshTokensTable)
      .set({ revokedAt: new Date(Date.now() - REFRESH_GRACE_MS - 1000) })
      .where(eq(refreshTokensTable.revokedReason, 'rotated'))
    await expect(sessions.rotate(refreshToken)).rejects.toThrow()
    await expect(sessions.rotate(next.refreshToken)).rejects.toThrow()
  })

  it('refuses a signed-out session, even within the minute', async () => {
    const { refreshToken } = await sessions.start(userId, PHONE)
    const next = await sessions.rotate(refreshToken)
    await sessions.endByToken(next.refreshToken)
    await expect(sessions.rotate(refreshToken)).rejects.toThrow()
    await expect(sessions.rotate(next.refreshToken)).rejects.toThrow()
  })

  it('lists one line per device, this one first, and ends the others', async () => {
    const id = await newUser()
    const phone = await sessions.start(id, PHONE)
    await sessions.rotate(phone.refreshToken)
    const laptop = await sessions.start(id, 'Safari · Mac')
    const phoneId = (await sessions.list(id)).find(
      (session) => session.device === PHONE,
    )!.id

    const list = await sessions.list(id, phoneId)
    expect(list.map(({ device, current }) => [device, current])).toEqual([
      [PHONE, true],
      ['Safari · Mac', false],
    ])
    expect(list[0].lastUsedAt.getTime()).toBeGreaterThanOrEqual(
      list[0].signedInAt.getTime(),
    )

    await sessions.endOthers(id, phoneId)
    expect(await sessions.list(id, phoneId)).toHaveLength(1)
    await expect(sessions.rotate(laptop.refreshToken)).rejects.toThrow()
  })

  it("never ends someone else's session", async () => {
    const id = await newUser()
    await sessions.start(id, PHONE)
    const [{ id: theirs }] = await sessions.list(id)
    await expect(sessions.end(userId, theirs)).rejects.toThrow('not found')
    expect(await sessions.list(id)).toHaveLength(1)
    await sessions.end(id, theirs)
    expect(await sessions.list(id)).toEqual([])
  })

  it.each([
    { revokedReason: 'ended' as const },
    { revokedReason: 'bored' as never, revokedAt: new Date() },
  ])('the database refuses an impossible end: %o', async (end) => {
    const row = {
      userId,
      familyId: crypto.randomUUID(),
      tokenHash: crypto.randomUUID(),
      expiresAt: new Date(),
    }
    await expect(
      database.db.insert(refreshTokensTable).values({ ...row, ...end }),
    ).rejects.toMatchObject({
      cause: { constraint_name: 'refresh_tokens_revoked_reason' },
    })
  })
})
