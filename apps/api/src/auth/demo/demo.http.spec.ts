import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { eq } from 'drizzle-orm'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { AppModule } from '#/app.module'
import { configureApp } from '#/config/configure-app'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import { usersTable } from '#/database/schema'
import { DEMO_USER } from './demo.service'

/** The demo account over HTTP, on the real test database. */

vi.mock('#/config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

describe('Demo account', () => {
  let app: NestFastifyApplication
  let db: DatabaseService['db']

  const signIn = () => app.inject({ method: 'POST', url: '/api/auth/demo' })
  const signInOnPhone = (headers = {}) =>
    app.inject({ method: 'POST', url: '/api/auth/native/demo', headers })
  const demoUsers = () =>
    db.select().from(usersTable).where(eq(usersTable.email, DEMO_USER.email))
  const forget = () =>
    db.delete(usersTable).where(eq(usersTable.email, DEMO_USER.email))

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
    db = app.get(DatabaseService).db
  })

  beforeEach(forget)

  afterAll(async () => {
    env.DEMO_ACCOUNT = false
    await forget()
    await app.close()
  })

  it('does not exist unless the server asks for it', async () => {
    const status = await app.inject({ url: '/api/auth/demo' })
    expect(status.json()).toEqual({ available: false })

    const res = await signIn()
    expect(res.statusCode).toBe(404)
    expect(res.cookies).toEqual([])
    expect((await signInOnPhone()).statusCode).toBe(404)
    expect(await demoUsers()).toEqual([])
  })

  it('signs every visitor in to the same account', async () => {
    env.DEMO_ACCOUNT = true
    const status = await app.inject({ url: '/api/auth/demo' })
    expect(status.json()).toEqual({ available: true })

    const [first, second] = [await signIn(), await signIn()]
    expect([first.statusCode, second.statusCode]).toEqual([200, 200])
    expect(await demoUsers()).toHaveLength(1)

    const token = second.cookies.find(({ name }) => name === 'token')
    const me = await app.inject({
      url: '/api/auth/me',
      cookies: { token: token?.value ?? '' },
    })
    expect(me.json()).toMatchObject(DEMO_USER)
    expect(me.json()).toHaveProperty('emailVerifiedAt', expect.any(String))
  })

  it('gives the mobile app its tokens, and a browser nothing', async () => {
    env.DEMO_ACCOUNT = true
    const res = await signInOnPhone({ 'x-app-platform': 'ios' })
    expect(res.statusCode).toBe(200)
    expect(res.cookies).toEqual([])
    const me = await app.inject({
      url: '/api/auth/me',
      headers: { authorization: `Bearer ${res.json().accessToken}` },
    })
    expect(me.json()).toMatchObject(DEMO_USER)

    const browser = await signInOnPhone({ origin: env.APP_URL })
    expect(browser.statusCode).toBe(403)
    expect(browser.json()).not.toHaveProperty('accessToken')
  })

  it('comes back after a visitor deleted or renamed it', async () => {
    env.DEMO_ACCOUNT = true
    await signIn()
    await db
      .update(usersTable)
      .set({ name: 'Quelqu’un d’autre' })
      .where(eq(usersTable.email, DEMO_USER.email))
    await signIn()
    expect((await demoUsers())[0]?.name).toBe(DEMO_USER.name)

    await forget()
    expect((await signIn()).statusCode).toBe(200)
  })

  /** What the last visitor sees of the account. */
  const visit = async () => {
    const token = (await signIn()).cookies.find(({ name }) => name === 'token')
    return async (path: string, method: 'GET' | 'DELETE' = 'GET') => {
      const res = await app.inject({
        method,
        url: `/api/${path}`,
        cookies: { token: token?.value ?? '' },
        headers: { origin: env.APP_URL },
      })
      return res.body ? res.json() : undefined
    }
  }

  it('is filled from the first visit, and new again the next day', async () => {
    env.DEMO_ACCOUNT = true
    const first = await visit()
    const { items, total } = await first('notes')
    expect(total).toBeGreaterThan(200)
    const figures = await first('notes/summary?timeZone=UTC')
    expect(figures.week[figures.today]).toBeGreaterThan(0)
    expect(figures.waiting).toBeGreaterThan(0)

    await first(`notes/${items[0].id}`, 'DELETE')
    expect((await (await visit())('notes')).total).toBe(total - 1)

    await db
      .update(usersTable)
      .set({ createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000) })
      .where(eq(usersTable.email, DEMO_USER.email))
    expect((await (await visit())('notes')).total).toBe(total)
    expect(await demoUsers()).toHaveLength(1)
  })

  it('is created once by two visitors arriving together', async () => {
    env.DEMO_ACCOUNT = true
    const both = await Promise.all([signIn(), signIn()])
    expect(both.map(({ statusCode }) => statusCode)).toEqual([200, 200])
    expect(await demoUsers()).toHaveLength(1)
  })
})
