import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/server'
import { createHash } from 'node:crypto'
import { eq, like } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppModule } from '#/app.module'
import { configureApp } from '#/config/configure-app'
import { DatabaseService } from '#/database/database.service'
import {
  notificationQueueTable,
  oauthAccountsTable,
  passkeyChallengesTable,
  usersTable,
} from '#/database/schema'
import { EmailService } from '#/email'
import type { PasskeyDto } from './passkeys.dto'
import { SoftAuthenticator } from './soft-authenticator'

/** Passkeys over HTTP, on the real test database, with a real signature. */

vi.mock('#/config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

const run = `passkey-${Date.now()}`

interface Person {
  email: string
  token: string
}

describe('Passkeys', () => {
  let app: NestFastifyApplication
  let database: DatabaseService
  let db: DatabaseService['db']
  let requests = 0

  const send = (
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    { token, body }: { token?: string; body?: object } = {},
  ) =>
    app.inject({
      method,
      url: `/api/auth/${path}`,
      payload: body,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      // One address each: the rate limits are not the subject here.
      remoteAddress: `10.0.3.${++requests}`,
    })

  async function person(): Promise<Person> {
    const email = `${run}-${++requests}@temply.test`
    const res = await send('POST', 'native/register', {
      body: { email, name: 'Ada', password: 'correct-horse-battery' },
    })
    return { email, token: res.json<{ accessToken: string }>().accessToken }
  }

  async function askCreation({ token }: Person) {
    const res = await send('POST', 'passkeys/options', { token })
    return res.json<{ options: PublicKeyCredentialCreationOptionsJSON }>()
      .options
  }

  const create = ({ token }: Person, response: object) =>
    send('POST', 'passkeys', { token, body: { response } })

  async function withPasskey(owner: Person) {
    const phone = new SoftAuthenticator()
    const res = await create(owner, phone.register(await askCreation(owner)))
    expect(res.statusCode).toBe(201)
    return { phone, id: res.json<PasskeyDto>().id }
  }

  async function askSignIn() {
    const res = await send('POST', 'passkey-sign-in/options')
    return res.json<{ options: PublicKeyCredentialRequestOptionsJSON }>()
      .options
  }

  const signIn = (response: object) =>
    send('POST', 'passkey-sign-in', { body: { response } })

  const forgetPassword = ({ email }: Person) =>
    db
      .update(usersTable)
      .set({ passwordHash: null })
      .where(eq(usersTable.email, email))

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailService)
      .useValue({ sendEmailVerification: vi.fn(), sendPasswordReset: vi.fn() })
      .compile()
    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    )
    await configureApp(app)
    await app.init()
    await app.getHttpAdapter().getInstance().ready()
    database = module.get(DatabaseService)
    db = database.db
  })

  afterAll(async () => {
    await db.delete(usersTable).where(like(usersTable.email, `${run}%`))
    await app.close()
  })

  it('signs in with a passkey alone, and lists it without its key', async () => {
    const ada = await person()
    const { phone, id } = await withPasskey(ada)

    const res = await signIn(phone.authenticate(await askSignIn()))
    expect(res.statusCode).toBe(200)
    const token = res.cookies.find((c) => c.name === 'token')?.value
    const me = await send('GET', 'me', { token })
    expect(me.json()).toMatchObject({ email: ada.email })

    const list = await send('GET', 'passkeys', { token: ada.token })
    expect(list.json()).toEqual([
      {
        id,
        device: null,
        createdAt: expect.any(String),
        lastUsedAt: expect.any(String),
      },
    ])
  })

  it('gives the mobile app a code, and the browser no session', async () => {
    const { phone } = await withPasskey(await person())
    const verifier = 'kept-by-the-app'
    const res = await send('POST', 'passkey-sign-in/app', {
      body: {
        response: phone.authenticate(await askSignIn()),
        app: createHash('sha256').update(verifier).digest('base64url'),
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.cookies).toEqual([])
    const code = new URL(res.json<{ url: string }>().url).searchParams.get(
      'code',
    )
    const opened = await send('POST', 'native/handoff', {
      body: { code, verifier },
    })
    expect(opened.json()).toHaveProperty('accessToken')
  })

  it('takes an answer once', async () => {
    const { phone } = await withPasskey(await person())
    const answer = phone.authenticate(await askSignIn())
    expect((await signIn(answer)).statusCode).toBe(200)
    expect((await signIn(answer)).statusCode).toBe(401)
  })

  it('refuses an old question, another site, or no Face ID', async () => {
    const { phone } = await withPasskey(await person())
    const old = await askSignIn()
    await db
      .update(passkeyChallengesTable)
      .set({ expiresAt: new Date(0) })
      .where(eq(passkeyChallengesTable.challenge, old.challenge))

    const answers = [
      phone.authenticate(old),
      phone.authenticate(await askSignIn(), { origin: 'https://evil.test' }),
      phone.authenticate(await askSignIn(), { skipUserVerification: true }),
      new SoftAuthenticator().authenticate(await askSignIn()),
      {},
    ]
    for (const answer of answers)
      expect((await signIn(answer)).statusCode).toBe(401)
  })

  it('creates a passkey only for the account that asked', async () => {
    const [ada, eve] = [await person(), await person()]
    const phone = new SoftAuthenticator()
    const answer = phone.register(await askCreation(ada))
    expect((await create(eve, answer)).statusCode).toBe(400)

    const signInAnswer = phone.authenticate(await askSignIn())
    expect((await signIn(signInAnswer)).statusCode).toBe(401)
  })

  it('deletes a passkey, which no longer signs in; never someone else’s', async () => {
    const [ada, eve] = [await person(), await person()]
    const { phone, id } = await withPasskey(ada)
    const remove = ({ token }: Person) =>
      send('DELETE', `passkeys/${id}`, { token })

    expect((await remove(eve)).statusCode).toBe(404)
    expect((await remove(ada)).statusCode).toBe(204)
    const answer = phone.authenticate(await askSignIn())
    expect((await signIn(answer)).statusCode).toBe(401)
  })

  it('tells the owner when a passkey is added or deleted', async () => {
    const ada = await person()
    const { id } = await withPasskey(ada)
    await send('DELETE', `passkeys/${id}`, { token: ada.token })
    const [user] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, ada.email))
    const told = await database.asOwner(user.id, async () =>
      database.db
        .select({ title: notificationQueueTable.title })
        .from(notificationQueueTable)
        .orderBy(notificationQueueTable.createdAt),
    )
    expect(told.map(({ title }) => title)).toEqual([
      'Passkey ajoutée',
      'Passkey supprimée',
    ])
  })

  it('keeps the last way to sign in, even against two deletions at once', async () => {
    const ada = await person()
    const [first, second] = [await withPasskey(ada), await withPasskey(ada)]
    await forgetPassword(ada)
    const remove = (id: string) =>
      send('DELETE', `passkeys/${id}`, { token: ada.token })

    const answers = await Promise.all([remove(first.id), remove(second.id)])
    expect(answers.map((res) => res.statusCode).sort()).toEqual([204, 409])

    const [user] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, ada.email))
    await db
      .insert(oauthAccountsTable)
      .values({ userId: user.id, provider: 'google', providerId: run })
    const [left] = (await send('GET', 'passkeys', { token: ada.token })).json<
      PasskeyDto[]
    >()
    expect((await remove(left.id)).statusCode).toBe(204)
  })
})
