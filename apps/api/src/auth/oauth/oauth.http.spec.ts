import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { createHash } from 'node:crypto'
import { eq, like } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppModule } from '#/app.module'
import { configureApp } from '#/config/configure-app'
import { DatabaseService } from '#/database/database.service'
import {
  handoffsTable,
  oauthAccountsTable,
  usersTable,
} from '#/database/schema'
import { EmailService } from '#/email'
import { FakeProvider, idToken, providers } from './fake-provider'
import { OAUTH_FETCH, OAUTH_PROVIDERS } from './providers'
import type { ProviderId } from './providers'

/** Sign-in with Google and Apple over HTTP, on the real test database. */

vi.mock('#/config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

const run = `oauth-${Date.now()}`
const mail = (name: string, domain = 'gmail.com') => `${run}-${name}@${domain}`

const ISSUERS = {
  google: 'https://accounts.google.com',
  apple: 'https://appleid.apple.com',
}
const LANDING = 'http://localhost:3000'
const PASSWORD = 'correct-horse-battery'

/** What a browser sends when Apple's page posts its form to the app. */
const FROM_APPLE = {
  origin: 'https://appleid.apple.com',
  'sec-fetch-site': 'cross-site',
  'sec-fetch-mode': 'navigate',
  'content-type': 'application/x-www-form-urlencoded',
}

describe('Sign-in with Google and Apple', () => {
  const provider = new FakeProvider()
  let app: NestFastifyApplication
  let db: DatabaseService['db']
  let requests = 0

  // One address each: the rate limits are not the subject here.
  const remoteAddress = () => `10.0.2.${++requests}`

  /** Leaves for the provider; what the browser keeps, and what the provider got. */
  async function leave(id: ProviderId, forApp?: string) {
    const res = await app.inject({
      url: `/api/auth/${id}${forApp ? `?app=${forApp}` : ''}`,
      remoteAddress: remoteAddress(),
    })
    const url = new URL(res.headers.location as string)
    const [cookie] = res.cookies
    return {
      cookie,
      parameters: url.searchParams,
      state: url.searchParams.get('state') ?? '',
      nonce: url.searchParams.get('nonce') ?? '',
    }
  }

  /** The whole trip, with these claims in the provider's token. */
  async function signIn(
    id: ProviderId,
    claims: Record<string, unknown>,
    form: Record<string, string> = {},
    forApp?: string,
  ) {
    const { cookie, state, nonce } = await leave(id, forApp)
    const aud = `${id}-web`
    provider.token = idToken({ iss: ISSUERS[id], aud, nonce, ...claims })
    return comeBack(id, { code: 'code', state, ...form }, cookie.value)
  }

  function comeBack(
    id: ProviderId,
    answer: Record<string, string>,
    flow?: string,
  ) {
    const fields = new URLSearchParams(answer).toString()
    const url = `/api/auth/${id}/callback`
    const shared = {
      remoteAddress: remoteAddress(),
      ...(flow && { cookies: { oauth_flow: flow } }),
    }
    return id === 'apple'
      ? app.inject({
          ...shared,
          method: 'POST',
          url,
          payload: fields,
          headers: FROM_APPLE,
        })
      : app.inject({ ...shared, url: `${url}?${fields}` })
  }

  const native = (payload: object, headers: Record<string, string> = {}) =>
    app.inject({
      method: 'POST',
      url: '/api/auth/native/identity',
      payload,
      headers,
      remoteAddress: remoteAddress(),
    })

  const login = (email: string) =>
    app.inject({
      method: 'POST',
      url: '/api/auth/native/login',
      payload: { email, password: PASSWORD },
      remoteAddress: remoteAddress(),
    })

  async function register(email: string, verified: boolean) {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/native/register',
      payload: { email, name: 'Ada', password: PASSWORD },
      remoteAddress: remoteAddress(),
    })
    if (verified)
      await db
        .update(usersTable)
        .set({ emailVerifiedAt: new Date() })
        .where(eq(usersTable.email, email))
    return res.json<{ refreshToken: string }>()
  }

  const userOf = async (email: string) => {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
    return user
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailService)
      .useValue({ sendEmailVerification: vi.fn(), sendPasswordReset: vi.fn() })
      .overrideProvider(OAUTH_PROVIDERS)
      .useValue(providers)
      .overrideProvider(OAUTH_FETCH)
      .useValue(provider.fetch)
      .compile()
    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    )
    await configureApp(app)
    await app.init()
    await app.getHttpAdapter().getInstance().ready()
    db = module.get(DatabaseService).db
  })

  afterAll(async () => {
    await db.delete(usersTable).where(like(usersTable.email, `${run}%`))
    await app.close()
  })

  it('names the providers set up', async () => {
    const res = await app.inject({ url: '/api/auth/providers' })
    expect(res.json()).toEqual({
      web: ['google', 'apple'],
      native: ['google', 'apple'],
      passkey: false,
    })
  })

  it('leaves for Google with PKCE, and never sends the verifier', async () => {
    const { parameters, cookie } = await leave('google')
    expect(parameters.get('code_challenge_method')).toBe('S256')
    expect(parameters.get('redirect_uri')).toBe(
      providers.google.web?.redirectUri,
    )
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax' })

    await signIn('google', {
      sub: `${run}-pkce`,
      email: mail('pkce'),
      email_verified: true,
    })
    const verifier = provider.exchanged?.get('code_verifier') ?? ''
    expect(verifier).not.toBe('')
    expect(parameters.toString()).not.toContain(verifier)
  })

  it('takes the form Apple posts from its own site', async () => {
    const { cookie } = await leave('apple')
    // Without `None` and `Secure`, a browser drops the cookie on that request.
    expect(cookie).toMatchObject({ sameSite: 'None', secure: true })

    const email = mail('apple')
    const res = await signIn(
      'apple',
      { sub: `${run}-apple`, email, email_verified: 'true' },
      { user: '{"name":{"firstName":"Ada","lastName":"Lovelace"}}' },
    )
    expect(res.statusCode).toBe(302)
    expect(res.headers.location).toBe(`${LANDING}/auth/success`)
    expect(res.cookies.map((c) => c.name)).toEqual(
      expect.arrayContaining(['token', 'refresh_token']),
    )
    expect(await userOf(email)).toMatchObject({
      name: 'Ada Lovelace',
      emailVerifiedAt: expect.any(Date),
    })
  })

  it('finds the account again by the provider’s id, without any email', async () => {
    const sub = `${run}-again`
    await signIn('apple', { sub, email: mail('again'), email_verified: true })
    const res = await signIn('apple', { sub })
    expect(res.headers.location).toBe(`${LANDING}/auth/success`)
    const links = await db
      .select()
      .from(oauthAccountsTable)
      .where(eq(oauthAccountsTable.providerId, sub))
    expect(links).toHaveLength(1)
  })

  it('refuses an answer that is not this browser’s', async () => {
    const { cookie, state } = await leave('google')
    const other = await leave('google')
    const apple = await leave('apple')
    const answers = await Promise.all([
      comeBack('google', { code: 'code', state }),
      comeBack('google', { code: 'code', state: other.state }, cookie.value),
      comeBack('google', { code: 'code' }, cookie.value),
      comeBack(
        'google',
        { code: 'code', state: apple.state },
        apple.cookie.value,
      ),
      comeBack('google', { code: 'code', state }, 'forged'),
    ])
    for (const res of answers) {
      expect(res.headers.location).toBe(`${LANDING}/auth?error=failed`)
      expect(res.cookies.map((c) => c.name)).not.toContain('token')
    }
  })

  it('goes back to the sign-in page when the person gave up or the code is refused', async () => {
    const { cookie, state } = await leave('google')
    const cancelled = await comeBack(
      'google',
      { error: 'access_denied', state },
      cookie.value,
    )
    expect(cancelled.headers.location).toBe(`${LANDING}/auth?error=cancelled`)

    provider.token = null
    const refused = await comeBack(
      'google',
      { code: 'code', state },
      cookie.value,
    )
    expect(refused.headers.location).toBe(`${LANDING}/auth?error=failed`)
  })

  it('refuses an email the provider did not verify', async () => {
    const email = mail('unverified')
    const res = await signIn('google', {
      sub: `${run}-unverified`,
      email,
      email_verified: false,
    })
    expect(res.headers.location).toBe(`${LANDING}/auth?error=email_unverified`)
    expect(await userOf(email)).toBeUndefined()
  })

  it('joins an account of the same mailbox and keeps its password', async () => {
    const email = mail('joined')
    await register(email, true)
    const joined = await signIn('google', {
      sub: `${run}-joined`,
      email: email.toUpperCase(),
      email_verified: true,
    })
    expect(joined.headers.location).toBe(`${LANDING}/auth/success`)
    expect((await login(email)).statusCode).toBe(200)
  })

  it('takes back an account someone else opened on the address', async () => {
    const email = mail('squatted')
    const { refreshToken } = await register(email, false)
    await signIn('apple', {
      sub: `${run}-squatted`,
      email,
      email_verified: true,
    })

    expect((await login(email)).statusCode).toBe(401)
    const renewed = await app.inject({
      method: 'POST',
      url: '/api/auth/native/refresh',
      payload: { refreshToken },
      remoteAddress: remoteAddress(),
    })
    expect(renewed.statusCode).toBe(401)
  })

  it('leaves an account alone when Google does not run its mailbox', async () => {
    const email = mail('company', 'example.test')
    await register(email, true)
    const res = await signIn('google', {
      sub: `${run}-company`,
      email,
      email_verified: true,
    })
    expect(res.headers.location).toBe(`${LANDING}/auth?error=email_taken`)
  })

  describe('in the browser a phone opened', () => {
    const verifier = 'a-secret-the-app-kept-for-itself'
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    const redeem = (code: string, secret = verifier) =>
      app.inject({
        method: 'POST',
        url: '/api/auth/native/handoff',
        payload: { code, verifier: secret },
        remoteAddress: remoteAddress(),
      })
    async function codeFor(name: string) {
      const claims = {
        sub: `${run}-${name}`,
        email: mail(name),
        email_verified: true,
      }
      const res = await signIn('google', claims, {}, challenge)
      const link = res.headers.location as string
      expect(link).toMatch(/^temply:\/\/signed-in\?code=/)
      // The browser itself is not signed in.
      expect(res.cookies.map((c) => c.name)).not.toContain('token')
      return new URL(link).searchParams.get('code') ?? ''
    }

    it('gives the app a code that opens one session', async () => {
      const code = await codeFor('handoff')
      const res = await redeem(code)
      expect(res.statusCode).toBe(200)
      expect(res.json()).toMatchObject({ refreshToken: expect.any(String) })
      expect((await redeem(code)).statusCode).toBe(401)
    })

    it('refuses who read the link without the secret, and burns the code', async () => {
      const code = await codeFor('stolen')
      expect((await redeem(code, 'a-guess')).statusCode).toBe(401)
      expect((await redeem(code)).statusCode).toBe(401)
    })

    it('refuses a code a minute later', async () => {
      const code = await codeFor('late')
      await db.update(handoffsTable).set({ expiresAt: new Date(0) })
      expect((await redeem(code)).statusCode).toBe(401)
    })

    it('goes back to the app when the person gave up', async () => {
      const { cookie, state } = await leave('google', challenge)
      const res = await comeBack(
        'google',
        { error: 'access_denied', state },
        cookie.value,
      )
      expect(res.headers.location).toBe('temply://signed-in?error=cancelled')
    })

    it('refuses a badly made secret from the start', async () => {
      const res = await app.inject({
        url: '/api/auth/google?app=x',
        remoteAddress: remoteAddress(),
      })
      expect(res.statusCode).toBe(400)
    })
  })

  describe('on the phone', () => {
    const nonce = 'a-nonce-made-by-the-app'
    const claims = {
      iss: ISSUERS.apple,
      aud: 'com.example.app',
      nonce: createHash('sha256').update(nonce).digest('hex'),
      sub: `${run}-phone`,
      email: mail('phone'),
      email_verified: true,
    }
    const body = { provider: 'apple', nonce, name: 'Ada Lovelace' }

    it('opens a session from the system’s own sheet', async () => {
      const res = await native({ ...body, idToken: idToken(claims) })
      expect(res.statusCode).toBe(200)
      expect(res.json()).toMatchObject({ refreshToken: expect.any(String) })
      expect(await userOf(claims.email)).toMatchObject({ name: body.name })
    })

    it('refuses a token taken without its nonce, or made for the web', async () => {
      const stolen = await native({
        ...body,
        nonce: 'another-nonce-of-the-app',
        idToken: idToken(claims),
      })
      const web = await native({
        ...body,
        idToken: idToken({ ...claims, aud: 'apple-web' }),
      })
      expect([stolen.statusCode, web.statusCode]).toEqual([401, 401])
    })

    it('refuses a browser', async () => {
      const res = await native(
        { ...body, idToken: idToken(claims) },
        { 'sec-fetch-site': 'none' },
      )
      expect(res.statusCode).toBe(403)
    })
  })
})
