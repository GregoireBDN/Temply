import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DatabaseService } from './database.service'
import { notesTable, usersTable } from './schema'

/** The transaction of a user, on the real test database. */
describe('DatabaseService.asOwner', () => {
  const database = new DatabaseService()
  let userId: string

  const write = (text: string, db = database.db) =>
    db.insert(notesTable).values({ text })
  const texts = async () =>
    (await database.db.select().from(notesTable)).map(({ text }) => text).sort()
  const saved = () => database.asOwner(userId, texts)

  beforeAll(async () => {
    const [user] = await database.db
      .insert(usersTable)
      .values({ email: `${randomUUID()}@temply.test`, name: 'Owner' })
      .returning()
    userId = user.id
  })
  beforeEach(() =>
    database.asOwner(userId, () => database.db.delete(notesTable)),
  )
  afterAll(async () => {
    await database.db.delete(usersTable).where(eq(usersTable.id, userId))
    await database.onModuleDestroy()
  })

  it('sees and writes no private row outside a user', async () => {
    await database.asOwner(userId, () => write('mine'))
    expect(await texts()).toEqual([])
    await expect(write('nobody')).rejects.toMatchObject({
      cause: { code: '42501' },
    })
  })

  it('undoes everything when it fails', async () => {
    await expect(
      database.asOwner(userId, async () => {
        await write('lost')
        throw new Error('refused')
      }),
    ).rejects.toThrow('refused')
    expect(await saved()).toEqual([])
  })

  it('fails rather than lose writes after a caught query error', async () => {
    await expect(
      database.asOwner(userId, async () => {
        await write('lost')
        await write('').catch(() => undefined)
      }),
    ).rejects.toMatchObject({ cause: { code: '25P02' } })
    expect(await saved()).toEqual([])
  })

  it('keeps side by side and nested transactions apart', async () => {
    const outcome = await database.asOwner(userId, () => {
      const outer = database.db
      return Promise.allSettled([
        outer.transaction(async (tx) => {
          await write('first', tx as unknown as typeof outer)
          await outer.transaction(() => write('nested'))
        }),
        outer.transaction(async () => {
          await write('second')
          await write('')
        }),
        outer.transaction(() => write('third')),
      ])
    })
    expect(outcome.map(({ status }) => status)).toEqual([
      'fulfilled',
      'rejected',
      'fulfilled',
    ])
    expect(await saved()).toEqual(['first', 'nested', 'third'])
  })

  it('leaves no user behind, for work that outlives it', async () => {
    let later: Promise<string[]> | undefined
    await database.asOwner(userId, async () => {
      await write('mine')
      later = new Promise((resolve) => setTimeout(resolve, 20)).then(texts)
    })
    expect(await later).toEqual([])
    const owners = await Promise.all(
      Array.from({ length: 12 }, () =>
        database.db.execute<{ owner: string | null }>(
          sql`select app_user_id() as owner`,
        ),
      ),
    )
    expect(owners.every(([{ owner }]) => owner === null)).toBe(true)
  })
})
