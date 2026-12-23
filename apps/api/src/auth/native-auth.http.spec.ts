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
import type { SessionDto } from './dto/session.dto'
import type { SessionTokens } from './sessions.service'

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
  let requests = 0

  const post = (
    path: string,
    payload: object,
    headers: Record<string, string> = {},
  ) =>
    app.inject({
      method: 'POST',
      url: `/api/auth/${path}`,
      payload,
      headers,
      // One address each: the rate limits are not the subject here.
      remoteAddress: `10.0.1.${++requests}`,
    })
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
    expect(Object.keys(res.json().session).sort()).toEqual([
      'accessToken',
      'refreshToken',
    ])
    expect(res.headers['set-cookie']).toBeUndefined()
    expect((await me(res.json().session.accessToken)).json()).toMatchObject({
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
    expect(res.json()).not.toHaveProperty('session')
  })

  it('keeps the tokens out of the web sign-in response', async () => {
    const res = await post('login', {
      email: account.email,
      password: account.password,
    })
    expect(res.json()).toEqual({ challenge: null })
  })

  it('renews the session, and ends it when an old token is replayed', async () => {
    const refresh = (refreshToken: string) =>
      post('native/refresh', { refreshToken })
    const first = await refresh(tokens.refreshToken)
    expect(first.statusCode).toBe(200)
    const second = await refresh(first.json().refreshToken)

    expect((await refresh(tokens.refreshToken)).statusCode).toBe(401)
    expect((await refresh(second.json().refreshToken)).statusCode).toBe(401)
  })

  it('lists the devices and signs one out', async () => {
    const credentials = { email: account.email, password: account.password }
    const signIn = async (platform: string) => {
      const headers = { 'x-app-platform': platform }
      const res = await post('native/login', credentials, headers)
      return res.json<{ session: SessionTokens }>().session
    }
    const phone = await signIn('ios')
    const other = await signIn('android')
    const call = (method: 'GET' | 'DELETE', path = '') =>
      app.inject({
        method,
        url: `/api/auth/sessions${path}`,
        headers: { authorization: `Bearer ${phone.accessToken}` },
      })

    const list = (await call('GET')).json<SessionDto[]>()
    expect(list[0]).toMatchObject({ device: 'App · iPhone', current: true })
    expect(JSON.stringify(list)).not.toMatch(/token|hash/i)
    const android = list.find((s) => s.device === 'App · Android')!
    expect((await call('DELETE', `/${android.id}`)).statusCode).toBe(204)
    expect((await call('DELETE', `/${android.id}`)).statusCode).toBe(404)
    expect(
      (await post('native/refresh', { refreshToken: other.refreshToken }))
        .statusCode,
    ).toBe(401)

    expect((await call('DELETE')).statusCode).toBe(204)
    expect((await call('GET')).json()).toHaveLength(1)
  })

  it('cannot renew a session after sign-out', async () => {
    const res = await post('native/login', {
      email: account.email,
      password: account.password,
    })
    const { refreshToken } = res.json<{ session: SessionTokens }>().session
    expect((await post('native/logout', { refreshToken })).statusCode).toBe(204)
    expect((await post('native/refresh', { refreshToken })).statusCode).toBe(
      401,
    )
  })
})
