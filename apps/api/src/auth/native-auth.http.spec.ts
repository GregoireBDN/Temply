import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppModule } from '../app.module'
import { configureApp } from '../config/configure-app'
import { DatabaseService } from '../database/database.service'
import { EmailService } from '../email/email.service'
import { usersTable } from '../user/user.schema'
import type { SessionTokens } from './auth.service'

/** The mobile app's session over HTTP, on the real test database. */

vi.mock('../config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

const account = {
  email: `native-${Date.now()}@temply.test`,
  name: 'Mobile',
  password: 'correct-horse-battery',
}

describe('Mobile app session', () => {
  let app: NestFastifyApplication
  let db: DatabaseService['db']
  let tokens: SessionTokens

  const post = (
    path: string,
    payload: object,
    headers: Record<string, string> = {},
  ) =>
    app.inject({ method: 'POST', url: `/api/auth/${path}`, payload, headers })
  const me = (token: string) =>
    app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: `Bearer ${token}` },
    })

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
    db = module.get(DatabaseService).db

    const res = await post('native/register', account)
    expect(res.statusCode).toBe(201)
    tokens = res.json()
  })

  afterAll(async () => {
    await db.delete(usersTable).where(eq(usersTable.email, account.email))
    await app.close()
  })

  it('opens a session with the tokens in the body and no cookie', async () => {
    const res = await post('native/login', {
      email: account.email,
      password: account.password,
    })
    expect(res.statusCode).toBe(200)
    expect(Object.keys(res.json()).sort()).toEqual([
      'accessToken',
      'refreshToken',
    ])
    expect(res.headers['set-cookie']).toBeUndefined()
    expect((await me(res.json().accessToken)).json()).toMatchObject({
      email: account.email,
    })
  })

  it('refuses a wrong password and a wrong token', async () => {
    const login = await post('native/login', {
      email: account.email,
      password: 'not-the-password',
    })
    expect(login.statusCode).toBe(401)
    expect((await me('not-a-token')).statusCode).toBe(401)
  })

  it.each([
    ['Sec-Fetch-Site', { 'sec-fetch-site': 'same-origin' }],
    ['Origin', { origin: 'http://localhost:3000' }],
  ])('never answers a browser (%s)', async (_name, headers) => {
    const res = await post(
      'native/login',
      { email: account.email, password: account.password },
      headers as Record<string, string>,
    )
    expect(res.statusCode).toBe(403)
    expect(res.json()).not.toHaveProperty('accessToken')
  })

  it('keeps the tokens out of the web sign-in response', async () => {
    const res = await post('login', {
      email: account.email,
      password: account.password,
    })
    expect(res.json()).toEqual({ success: true })
  })

  it('renews the session, and ends it when an old token is replayed', async () => {
    const renewed = await post('native/refresh', {
      refreshToken: tokens.refreshToken,
    })
    expect(renewed.statusCode).toBe(200)
    expect(renewed.json().refreshToken).not.toBe(tokens.refreshToken)

    const replayed = await post('native/refresh', {
      refreshToken: tokens.refreshToken,
    })
    expect(replayed.statusCode).toBe(401)
    const after = await post('native/refresh', {
      refreshToken: renewed.json().refreshToken,
    })
    expect(after.statusCode).toBe(401)
  })

  it('cannot renew a session after sign-out', async () => {
    const { refreshToken } = (
      await post('native/login', {
        email: account.email,
        password: account.password,
      })
    ).json<SessionTokens>()
    expect((await post('native/logout', { refreshToken })).statusCode).toBe(204)
    expect((await post('native/refresh', { refreshToken })).statusCode).toBe(
      401,
    )
  })
})
