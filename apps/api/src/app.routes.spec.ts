import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { inArray } from 'drizzle-orm'
import type { RouteOptions } from 'fastify'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppModule } from './app.module'
import { SessionsService } from '#/auth/sessions.service'
import { configureApp } from './config/configure-app'
import { DatabaseService } from './database/database.service'
import { usersTable } from './user/user.schema'

/**
 * Route audit of the whole API: every route Fastify registers requires a
 * session, except the allow-list below. A new controller is audited without
 * touching this file; a new public route has to be added here on purpose.
 */

vi.mock('./config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

/** The only routes reachable without a session. Keep this list short. */
const PUBLIC_ROUTES = [
  'GET /api/health',
  'GET /api/auth/providers',
  'GET /api/auth/google',
  'GET /api/auth/google/callback',
  'GET /api/auth/apple',
  'POST /api/auth/apple/callback',
  'POST /api/auth/passkey-sign-in',
  'POST /api/auth/passkey-sign-in/options',
  'POST /api/auth/passkey-sign-in/app',
  'GET /api/auth/demo',
  'POST /api/auth/demo',
  'POST /api/auth/register',
  'POST /api/auth/login',
  'POST /api/auth/second-step',
  'POST /api/auth/refresh',
  'POST /api/auth/logout',
  'POST /api/auth/native/demo',
  'POST /api/auth/native/register',
  'POST /api/auth/native/login',
  'POST /api/auth/native/second-step',
  'POST /api/auth/native/refresh',
  'POST /api/auth/native/logout',
  'POST /api/auth/native/identity',
  'POST /api/auth/native/handoff',
  'POST /api/auth/forgot-password',
  'POST /api/auth/reset-password',
  'POST /api/auth/reset-password/code',
  'POST /api/auth/verify-email',
]

describe('API routes', () => {
  let app: NestFastifyApplication
  let db: DatabaseService['db']
  let userId: string
  let otherId: string
  let cookie: string
  const routes: string[] = []

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    )
    app
      .getHttpAdapter()
      .getInstance()
      .addHook('onRoute', (route: RouteOptions) => {
        for (const method of [route.method].flat()) {
          if (method !== 'HEAD' && method !== 'OPTIONS')
            routes.push(`${method} ${route.url}`)
        }
      })
    await configureApp(app)
    await app.init()
    await app.getHttpAdapter().getInstance().ready()

    db = module.get(DatabaseService).db
    const run = Date.now()
    const users = await db
      .insert(usersTable)
      .values(
        ['one', 'two'].map((name) => ({
          email: `routes-${name}-${run}@temply.test`,
          name,
          passwordHash: 'not-a-real-hash',
        })),
      )
      .returning({ id: usersTable.id })
    userId = users[0].id
    otherId = users[1].id
    const sessions = module.get(SessionsService, { strict: false })
    cookie = `token=${(await sessions.start(userId, null)).accessToken}`
  })

  afterAll(async () => {
    await db.delete(usersTable).where(inArray(usersTable.id, [userId, otherId]))
    await app.close()
  })

  it('refuses every route outside the allow-list without a session', async () => {
    const guarded = routes.filter((route) => !PUBLIC_ROUTES.includes(route))
    expect(guarded.length).toBeGreaterThan(0)

    const open: string[] = []
    for (const route of guarded) {
      const [method, url] = route.split(' ')
      const res = await app.inject({
        method: method as 'GET',
        url: url.replace(/:\w+/g, otherId),
      })
      if (res.statusCode !== 401) open.push(`${route} → ${res.statusCode}`)
    }
    expect(open).toEqual([])
  })

  it('lists no public route that no longer exists', () => {
    expect(PUBLIC_ROUTES.filter((route) => !routes.includes(route))).toEqual([])
  })

  it('never returns the password hash', async () => {
    const me = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie },
    })
    const updated = await app.inject({
      method: 'PATCH',
      url: '/api/profile',
      headers: { cookie },
      payload: { name: 'Renamed' },
    })
    expect(me.json()).toMatchObject({ id: userId })
    expect(updated.json()).toMatchObject({ id: userId, name: 'Renamed' })
    expect(me.json()).not.toHaveProperty('passwordHash')
    expect(updated.json()).not.toHaveProperty('passwordHash')
  })

  it('refuses to change anything but the name and the theme', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/profile',
      headers: { cookie },
      payload: { passwordHash: 'x', emailVerifiedAt: new Date().toISOString() },
    })
    expect(res.statusCode).toBe(400)
  })

  it('refuses a write sent by a page on another origin', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/profile',
      headers: {
        cookie,
        origin: 'https://portal.example.test',
        'sec-fetch-site': 'same-site',
      },
      payload: { name: 'Forged' },
    })
    expect(res.statusCode).toBe(403)
  })

  it('deletes the signed-in account only', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: '/api/profile',
      headers: { cookie },
    })
    expect(res.statusCode).toBe(204)
    const left = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(inArray(usersTable.id, [userId, otherId]))
    expect(left).toEqual([{ id: otherId }])
  })
})
