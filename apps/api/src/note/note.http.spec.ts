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
    expect((await as(bob, 'GET', 'notes')).json()).toEqual([])
    expect((await as(alice, 'GET', `notes/${note.id}`)).json()).toEqual(note)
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
