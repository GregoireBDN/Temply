import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppModule } from '../app.module'
import { emailVerificationTokensTable } from '../auth/auth.schema'
import { SessionsService } from '#/auth/sessions.service'
import { configureApp } from '../config/configure-app'
import { DatabaseService } from '../database/database.service'
import { usersTable } from '../user/user.schema'
import { type Note, notesTable } from './note.schema'

/**
 * Two users over HTTP, on the real test database. `NoteService` never names the
 * user: these answers come from PostgreSQL. Copy it for a new private table.
 */

vi.mock('../config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

describe('Notes', () => {
  let app: NestFastifyApplication
  let database: DatabaseService
  let alice: string
  let bob: string
  let note: Note
  const tokens = new Map<string, string>()

  const as = (
    user: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    payload?: object,
  ) =>
    app.inject({
      method,
      url: `/api/${path}`,
      payload,
      headers: { authorization: `Bearer ${tokens.get(user)}` },
    })

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    )
    await configureApp(app)
    await app.init()
    await app.getHttpAdapter().getInstance().ready()

    database = module.get(DatabaseService)
    const users = await database.db
      .insert(usersTable)
      .values(
        ['alice', 'bob'].map((name) => ({
          email: `${name}-${crypto.randomUUID()}@temply.test`,
          name,
        })),
      )
      .returning({ id: usersTable.id })
    ;[alice, bob] = users.map(({ id }) => id)
    const sessions = module.get(SessionsService, { strict: false })
    for (const id of [alice, bob])
      tokens.set(id, (await sessions.start(id, null)).accessToken)

    note = (await as(alice, 'POST', 'notes', { text: 'Privée' })).json()
  })

  afterAll(async () => {
    await database.db
      .delete(usersTable)
      .where(inArray(usersTable.id, [alice, bob]))
    await app.close()
  })

  it('lets a user write, read, change and delete their notes', async () => {
    const created = await as(alice, 'POST', 'notes', { text: 'Courses' })
    expect(created.statusCode).toBe(201)
    const { id } = created.json<Note>()

    const changed = await as(alice, 'PATCH', `notes/${id}`, { text: 'Pain' })
    expect(changed.json()).toMatchObject({ id, text: 'Pain' })
    expect((await as(alice, 'GET', `notes/${id}`)).json()).toEqual(
      changed.json(),
    )
    expect((await as(alice, 'DELETE', `notes/${id}`)).statusCode).toBe(204)
    expect((await as(alice, 'GET', `notes/${id}`)).statusCode).toBe(404)
  })

  it("answers 404 for someone else's note, like for one that never existed", async () => {
    const answers = async (id: string) => [
      await as(bob, 'GET', `notes/${id}`),
      await as(bob, 'PATCH', `notes/${id}`, { text: 'Volée' }),
      await as(bob, 'DELETE', `notes/${id}`),
    ]
    const body = (res: { json(): { message: string } }) => res.json().message
    const foreign = await answers(note.id)
    const unknown = await answers(crypto.randomUUID())

    expect(foreign.map((res) => res.statusCode)).toEqual([404, 404, 404])
    expect(foreign.map(body)).toEqual(unknown.map(body))
    expect((await as(bob, 'GET', 'notes')).json()).toEqual({
      items: [],
      total: 0,
    })
    expect((await as(alice, 'GET', `notes/${note.id}`)).json()).toEqual(note)
  })

  it('ticks a note off, keeps its first date, and opens it again', async () => {
    const { id } = (
      await as(alice, 'POST', 'notes', { text: 'À cocher' })
    ).json<Note>()
    const patch = async (body: object) =>
      (await as(alice, 'PATCH', `notes/${id}`, body)).json<Note>()

    const { doneAt } = await patch({ done: true })
    expect(doneAt).toEqual(expect.any(String))
    expect(await patch({ done: true })).toMatchObject({ doneAt })
    expect(await patch({ text: 'Cochée' })).toMatchObject({ doneAt })
    expect(await patch({ done: false })).toMatchObject({
      text: 'Cochée',
      doneAt: null,
    })
    await as(alice, 'DELETE', `notes/${id}`)
  })

  describe('list', () => {
    let carol: string
    const texts = async (query: string) => {
      const res = await as(carol, 'GET', `notes?${query}`)
      const { items, total } = res.json<{ items: Note[]; total: number }>()
      return { texts: items.map(({ text }) => text), total }
    }

    beforeAll(async () => {
      const [user] = await database.db
        .insert(usersTable)
        .values({
          email: `carol-${crypto.randomUUID()}@temply.test`,
          name: 'carol',
        })
        .returning({ id: usersTable.id })
      carol = user.id
      const { accessToken } = await app
        .get(SessionsService, { strict: false })
        .start(carol, null)
      tokens.set(carol, accessToken)
      const day = (n: number) => new Date(Date.UTC(2026, 0, n))
      await database.asOwner(carol, () =>
        database.db.insert(notesTable).values([
          { text: 'Réserver le train', createdAt: day(1) },
          { text: 'Zoo à 100 %', createdAt: day(2), doneAt: day(3) },
          { text: 'Écrire à Léa', createdAt: day(3) },
          { text: 'arroser', createdAt: day(4) },
        ]),
      )
    })
    afterAll(() =>
      database.db.delete(usersTable).where(eq(usersTable.id, carol)),
    )

    it('searches without accents or capitals, and takes « % » as typed', async () => {
      expect((await texts('search=reserver')).texts).toEqual([
        'Réserver le train',
      ])
      expect((await texts('search=%C3%89CRIRE')).texts).toEqual([
        'Écrire à Léa',
      ])
      expect(await texts('search=%25')).toEqual({
        texts: ['Zoo à 100 %'],
        total: 1,
      })
    })

    it('filters by state', async () => {
      expect((await texts('state=done')).texts).toEqual(['Zoo à 100 %'])
      expect((await texts('state=open')).total).toBe(3)
    })

    it('sorts, accents included', async () => {
      expect((await texts('sort=text')).texts).toEqual([
        'arroser',
        'Écrire à Léa',
        'Réserver le train',
        'Zoo à 100 %',
      ])
      expect((await texts('sort=oldest')).texts[0]).toBe('Réserver le train')
      expect((await texts('')).texts[0]).toBe('arroser')
      expect((await texts('sort=ticked')).texts[0]).toBe('Zoo à 100 %')
    })

    it('reads page by page, with the total of the search', async () => {
      expect(await texts('limit=3')).toMatchObject({ total: 4 })
      expect(await texts('limit=3&offset=3')).toEqual({
        texts: ['Réserver le train'],
        total: 4,
      })
    })

    it.each(['limit=0', 'limit=101', 'offset=-1', 'sort=x', 'state=x'])(
      'refuses %s',
      async (query) => {
        const res = await as(carol, 'GET', `notes?${query}`)
        expect(res.statusCode).toBe(400)
      },
    )
  })

  describe('summary', () => {
    const DAY = 24 * 60 * 60 * 1000
    const ago = (days: number) => new Date(Date.now() - days * DAY - 1000)
    const read = async (timeZone: string) =>
      (await as(bob, 'GET', `notes/summary?timeZone=${timeZone}`)).json()

    beforeAll(() =>
      database.asOwner(bob, () =>
        database.db
          .insert(notesTable)
          .values([
            { text: 'À faire' },
            { text: 'Oubliée', createdAt: ago(8) },
            { text: 'Faite', doneAt: new Date() },
            { text: 'Il y a une semaine', doneAt: ago(7) },
            { text: 'Il y a trois semaines', doneAt: ago(21) },
          ]),
      ),
    )
    afterAll(() => database.asOwner(bob, () => database.db.delete(notesTable)))

    it("counts the user's own notes", async () => {
      const { week, today, ...figures } = await read('UTC')
      expect(figures).toEqual({ open: 2, done: 3, waiting: 1, lastWeek: 1 })
      expect(today).toBe((new Date().getUTCDay() + 6) % 7)
      expect(week).toEqual(
        Array.from({ length: 7 }, (_, i) => (i === today ? 1 : 0)),
      )
    })

    it("follows the user's clock", async () => {
      const east = await read('Pacific/Kiritimati')
      const west = await read('Pacific/Pago_Pago')
      expect(east.today).not.toBe(west.today)
      expect([east.week[east.today], west.week[west.today]]).toEqual([1, 1])
    })

    it('refuses an unknown time zone', async () => {
      const res = await as(bob, 'GET', 'notes/summary?timeZone=Ici')
      expect(res.statusCode).toBe(400)
    })
  })

  it('refuses a note written for someone else', async () => {
    const forged = await as(bob, 'POST', 'notes', { text: 'x', userId: alice })
    expect(forged.statusCode).toBe(400)
    await expect(
      database.asOwner(bob, () =>
        database.db.insert(notesTable).values({ text: 'x', userId: alice }),
      ),
    ).rejects.toMatchObject({ cause: { code: '42501' } })
  })

  it('refuses an empty note, in the API and in the database', async () => {
    const res = await as(alice, 'POST', 'notes', { text: '' })
    expect(res.statusCode).toBe(400)
    await expect(
      database.asOwner(alice, () =>
        database.db.insert(notesTable).values({ text: '' }),
      ),
    ).rejects.toMatchObject({ cause: { code: '23514' } })
  })

  it('still counts a wrong email code, though the route refuses', async () => {
    await database.db.insert(emailVerificationTokensTable).values({
      userId: bob,
      tokenHash: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 60_000),
      codeHash: '0'.repeat(64),
      codeExpiresAt: new Date(Date.now() + 60_000),
    })
    const res = await as(bob, 'POST', 'auth/verify-email/code', {
      code: '000000',
    })
    expect(res.statusCode).toBe(400)
    const [token] = await database.db
      .select()
      .from(emailVerificationTokensTable)
      .where(eq(emailVerificationTokensTable.userId, bob))
    expect(token.codeAttempts).toBe(1)
  })

  it('deletes the notes with their owner', async () => {
    expect((await as(alice, 'DELETE', 'profile')).statusCode).toBe(204)
    expect(
      await database.asOwner(alice, () =>
        database.db.select().from(notesTable),
      ),
    ).toEqual([])
  })
})
