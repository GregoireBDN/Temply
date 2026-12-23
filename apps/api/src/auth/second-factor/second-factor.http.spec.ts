import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { eq, inArray, like } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppModule } from '#/app.module'
import { AttemptsService, waitAfter } from '#/auth/attempts.service'
import { CONFIRMED_FOR_MS } from '#/auth/auth.constants'
import type { NativeLoginResultDto } from '#/auth/dto/auth.dto'
import { configureApp } from '#/config/configure-app'
import { DatabaseService } from '#/database/database.service'
import {
  attemptsTable,
  notificationQueueTable,
  recoveryCodesTable,
  refreshTokensTable,
  totpFactorsTable,
  usersTable,
} from '#/database/schema'
import { EmailService } from '#/email'
import type { TotpSetupDto } from './second-factor.dto'
import { base32Decode, totpCode, totpStep } from './totp'

/** The second step, the waits and the confirmation, on the real test database. */

vi.mock('#/config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

const run = `second-${Date.now()}`
const password = 'correct-horse-battery'

interface Person {
  id: string
  email: string
  token: string
}

describe('Second factor', () => {
  let app: NestFastifyApplication
  let database: DatabaseService
  let db: DatabaseService['db']
  let requests = 0
  const sendConfirmation = vi.fn()

  const send = (
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    { token, body }: { token?: string; body?: object } = {},
  ) =>
    app.inject({
      method,
      url: `/api/${path}`,
      payload: body,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      // One address each: the limits per address are not the subject here.
      remoteAddress: `10.1.${Math.floor(++requests / 250)}.${requests % 250}`,
    })

  async function person(): Promise<Person> {
    const email = `${run}-${++requests}@temply.test`
    const res = await send('POST', 'auth/native/register', {
      body: { email, name: 'Ada', password },
    })
    const { accessToken } = res.json<{ accessToken: string }>()
    const [{ id }] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
    return { id, email, token: accessToken }
  }

  const login = (email: string, secret = password) =>
    send('POST', 'auth/native/login', { body: { email, password: secret } })

  const challengeOf = async ({ email }: Person) =>
    (await login(email)).json<NativeLoginResultDto>().challenge

  const secondStep = (challenge: string | undefined, code: string) =>
    send('POST', 'auth/native/second-step', { body: { challenge, code } })

  /** `later` steps ahead: a code works once, and the next one is 30 s away. */
  const codeOf = (secret: string, later = 0) =>
    totpCode(base32Decode(secret), totpStep(new Date()) + later)

  async function withApp(owner: Person) {
    const { token } = owner
    const setup = await send('POST', 'auth/second-factor/setup', { token })
    const { secret } = setup.json<TotpSetupDto>()
    // The code of the step before, so that the present one is still new.
    const res = await send('POST', 'auth/second-factor', {
      token,
      body: { code: codeOf(secret, -1) },
    })
    expect(res.statusCode).toBe(201)
    return { secret, codes: res.json<{ codes: string[] }>().codes }
  }

  const status = async ({ token }: Person) =>
    (await send('GET', 'auth/second-factor', { token })).json<object>()

  /** As if the person had signed in long ago. */
  const age = ({ id }: Person) =>
    db
      .update(refreshTokensTable)
      .set({ confirmedAt: new Date(Date.now() - CONFIRMED_FOR_MS - 1000) })
      .where(eq(refreshTokensTable.userId, id))

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailService)
      .useValue({
        sendEmailVerification: vi.fn(),
        sendPasswordReset: vi.fn(),
        sendConfirmation,
      })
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

  describe('sign-in', () => {
    it('stops at the password when the app is on, and the code finishes it', async () => {
      const ada = await person()
      const { secret } = await withApp(ada)

      const answer = (await login(ada.email)).json<NativeLoginResultDto>()
      expect(answer).toEqual({ challenge: expect.any(String) as string })
      const { challenge } = answer
      expect((await secondStep(challenge, '000000')).statusCode).toBe(400)

      const code = codeOf(secret)
      const res = await secondStep(challenge, code)
      expect(res.statusCode).toBe(200)
      expect(res.json()).toHaveProperty('accessToken')
      // The same code, seen over the shoulder, never works again.
      const again = await secondStep(await challengeOf(ada), code)
      expect(again.statusCode).toBe(400)
    })

    it('sets the cookies of the web app after the code only', async () => {
      const ada = await person()
      const { secret } = await withApp(ada)
      const first = await send('POST', 'auth/login', {
        body: { email: ada.email, password },
      })
      expect(first.cookies).toEqual([])
      const { challenge } = first.json<{ challenge: string }>()
      const second = await send('POST', 'auth/second-step', {
        body: { challenge, code: codeOf(secret) },
      })
      expect(second.cookies.map((cookie) => cookie.name)).toContain('token')
    })

    it('never takes the challenge for a session', async () => {
      const ada = await person()
      await withApp(ada)
      const token = await challengeOf(ada)
      expect((await send('GET', 'auth/me', { token })).statusCode).toBe(401)
    })

    it('never takes a session for a challenge', async () => {
      const ada = await person()
      const { secret } = await withApp(ada)
      const res = await secondStep(ada.token, codeOf(secret))
      expect(res.statusCode).toBe(401)
    })

    it('accepts each recovery code once, even sent twice together', async () => {
      const ada = await person()
      const { codes } = await withApp(ada)
      const challenge = await challengeOf(ada)
      const typed = codes[0].toUpperCase().replace('-', ' ')
      const both = await Promise.all([
        secondStep(challenge, typed),
        secondStep(challenge, typed),
      ])
      expect(both.map((res) => res.statusCode).sort()).toEqual([200, 400])
      expect(await status(ada)).toEqual({ enabled: true, recoveryCodesLeft: 9 })
    })
  })

  describe('setting it up', () => {
    it('tells the owner when it is turned on, then off', async () => {
      const ada = await person()
      await withApp(ada)
      await send('DELETE', 'auth/second-factor', { token: ada.token })
      // Already off: nothing to tell.
      await send('DELETE', 'auth/second-factor', { token: ada.token })
      const told = await database.asOwner(ada.id, async () =>
        database.db
          .select({ title: notificationQueueTable.title })
          .from(notificationQueueTable)
          .orderBy(notificationQueueTable.createdAt),
      )
      expect(told.map(({ title }) => title)).toEqual([
        'Double vérification activée',
        'Double vérification désactivée',
      ])
    })

    it('is on only once a code was typed', async () => {
      const ada = await person()
      await send('POST', 'auth/second-factor/setup', { token: ada.token })
      expect(await status(ada)).toMatchObject({ enabled: false })
      expect((await login(ada.email)).json()).toHaveProperty('session')
    })

    it('keeps no secret and no recovery code in clear', async () => {
      const ada = await person()
      const { secret, codes } = await withApp(ada)
      const stored = JSON.stringify([
        await db
          .select()
          .from(totpFactorsTable)
          .where(eq(totpFactorsTable.userId, ada.id)),
        await db
          .select()
          .from(recoveryCodesTable)
          .where(eq(recoveryCodesTable.userId, ada.id)),
      ])
      for (const clear of [secret, codes[0], codes[0].replace('-', '')])
        expect(stored).not.toContain(clear)
    })

    it('replaces the recovery codes', async () => {
      const ada = await person()
      const { codes } = await withApp(ada)
      const path = 'auth/second-factor/recovery-codes'
      const res = await send('POST', path, { token: ada.token })
      const [fresh] = res.json<{ codes: string[] }>().codes
      const challenge = await challengeOf(ada)
      expect((await secondStep(challenge, codes[0])).statusCode).toBe(400)
      expect((await secondStep(challenge, fresh)).statusCode).toBe(200)
    })

    it('turns off, with its recovery codes', async () => {
      const ada = await person()
      await withApp(ada)
      await send('DELETE', 'auth/second-factor', { token: ada.token })
      expect(await status(ada)).toEqual({
        enabled: false,
        recoveryCodesLeft: 0,
      })
      expect((await login(ada.email)).json()).toHaveProperty('session')
    })

    it('refuses a second app in use in the database', async () => {
      const ada = await person()
      await withApp(ada)
      await expect(
        db.insert(totpFactorsTable).values({
          userId: ada.id,
          secret: 'x',
          confirmedAt: new Date(),
          lastUsedStep: 1,
        }),
      ).rejects.toMatchObject({
        cause: { constraint_name: 'totp_factors_one_confirmed' },
      })
    })

    it('refuses an app in use without a used code in the database', async () => {
      const ada = await person()
      await expect(
        db.insert(totpFactorsTable).values({
          userId: ada.id,
          secret: 'x',
          confirmedAt: new Date(),
        }),
      ).rejects.toMatchObject({
        cause: { constraint_name: 'totp_factors_used_once_confirmed' },
      })
    })
  })

  describe('repeated failures', () => {
    it('wait longer and longer', () => {
      expect([4, 5, 6, 9, 10, 50].map((n) => waitAfter(n) / 1000)).toEqual([
        0, 15, 30, 240, 900, 900,
      ])
    })

    it('make even the right password wait, from any address', async () => {
      const ada = await person()
      // Together: none slips through before the others are counted.
      const tries = await Promise.all(
        Array.from({ length: 8 }, () => login(ada.email, 'wrong-password')),
      )
      const refused = tries.filter((res) => res.statusCode === 401)
      expect(refused).toHaveLength(5)

      const res = await login(ada.email.toUpperCase())
      expect(res.statusCode).toBe(429)
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0)
    })

    it('say nothing about who has an account', async () => {
      const email = `${run}-nobody@temply.test`
      for (let i = 0; i < 5; i++) await login(email)
      expect((await login(email)).statusCode).toBe(429)
    })

    it('hold back the codes too', async () => {
      const ada = await person()
      const { secret } = await withApp(ada)
      const challenge = await challengeOf(ada)
      for (let i = 0; i < 5; i++) await secondStep(challenge, '000000')
      const res = await secondStep(challenge, codeOf(secret))
      expect(res.statusCode).toBe(429)
    })

    it('are forgotten after a success', async () => {
      const ada = await person()
      for (let round = 0; round < 2; round++) {
        for (let i = 0; i < 4; i++) await login(ada.email, 'wrong-password')
        expect((await login(ada.email)).statusCode).toBe(200)
      }
    })

    it('survive a success that clears them at the same moment', async () => {
      const attempts = app.get(AttemptsService, { strict: false })
      const email = `${run}-race@temply.test`
      const signIns = async () => {
        for (let round = 0; round < 50; round++) {
          await attempts.count('password', email)
          await attempts.clear('password', email)
        }
      }
      await expect(Promise.all([signIns(), signIns()])).resolves.toBeDefined()
    })

    it('keep no address in clear', async () => {
      const ada = await person()
      await login(ada.email, 'wrong-password')
      const rows = JSON.stringify(await db.select().from(attemptsTable))
      expect(rows).not.toContain(ada.email)
    })
  })

  describe('a sensitive action', () => {
    const setUp = ({ token }: Person) =>
      send('POST', 'auth/second-factor/setup', { token })

    it('asks who is there some time after the sign-in', async () => {
      const ada = await person()
      await age(ada)
      const { token } = ada
      const refused = await Promise.all([
        setUp(ada),
        send('DELETE', 'auth/second-factor', { token }),
        send('POST', 'auth/passkeys/options', { token }),
        send('DELETE', 'profile', { token }),
      ])
      for (const res of refused) {
        expect(res.statusCode).toBe(403)
        expect(res.json()).toMatchObject({ message: ['Confirmation required'] })
      }
    })

    it('goes on after the password', async () => {
      const ada = await person()
      await age(ada)
      const confirm = (secret: string) =>
        send('POST', 'auth/confirm/password', {
          token: ada.token,
          body: { password: secret },
        })
      expect((await confirm('wrong-password')).statusCode).toBe(400)
      expect((await setUp(ada)).statusCode).toBe(403)
      expect((await confirm(password)).statusCode).toBe(204)
      expect((await setUp(ada)).statusCode).toBe(201)
    })

    it('goes on after a code by email, for an account without a password', async () => {
      const ada = await person()
      await age(ada)
      await db
        .update(usersTable)
        .set({ passwordHash: null })
        .where(inArray(usersTable.id, [ada.id]))
      const { token } = ada
      const ways = await send('GET', 'auth/confirm', { token })
      expect(ways.json()).toEqual({ password: false })

      await send('POST', 'auth/confirm/email', { token })
      expect(sendConfirmation).toHaveBeenLastCalledWith(
        ada.email,
        expect.stringMatching(/^\d{6}$/),
      )
      const code = sendConfirmation.mock.lastCall?.[1] as string
      const res = await send('POST', 'auth/confirm/code', {
        token,
        body: { code },
      })
      expect(res.statusCode).toBe(204)
      expect((await setUp(ada)).statusCode).toBe(201)
    })

    it('stays confirmed for this session only, also once renewed', async () => {
      const ada = await person()
      const other = (await login(ada.email)).json<NativeLoginResultDto>()
      await age(ada)
      await send('POST', 'auth/confirm/password', {
        token: ada.token,
        body: { password },
      })
      expect((await setUp(ada)).statusCode).toBe(201)

      const renewed = await send('POST', 'auth/native/refresh', {
        body: { refreshToken: other.session?.refreshToken },
      })
      const { accessToken } = renewed.json<{ accessToken: string }>()
      const res = await setUp({ ...ada, token: accessToken })
      expect(res.statusCode).toBe(403)
    })
  })
})
