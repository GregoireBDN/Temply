import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { inArray } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { AppModule } from '../app.module'
import { SessionsService } from '#/auth/sessions.service'
import { configureApp } from '../config/configure-app'
import { DatabaseService } from '../database/database.service'
import { usersTable } from '../user/user.schema'
import { demoDays } from './habit.demo'
import type { HabitBoardDto } from './habit.dto'
import { habitDaysTable, habitsTable } from './habit.schema'

vi.mock('../config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

const DAY = 24 * 60 * 60 * 1000
const ago = (days: number) =>
  new Date(Date.now() - days * DAY).toISOString().slice(0, 10)

let app: NestFastifyApplication
let database: DatabaseService
let alice: string
let bob: string
const tokens = new Map<string, string>()

const as = (
  user: string,
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  payload?: object,
) =>
  app.inject({
    method,
    url: `/api/habits${path}`,
    payload,
    headers: { authorization: `Bearer ${tokens.get(user)}` },
  })
const board = async (user: string, timeZone = 'UTC') =>
  (await as(user, 'GET', `?timeZone=${timeZone}`)).json<HabitBoardDto>()

/** A habit of Alice, kept on the days given. */
async function habit(...days: number[]) {
  const id = crypto.randomUUID()
  await database.asOwner(alice, async () => {
    await database.db.insert(habitsTable).values({ id, name: 'Lire' })
    if (days.length)
      await database.db
        .insert(habitDaysTable)
        .values(days.map((day) => ({ habitId: id, day: ago(day) })))
  })
  return id
}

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
})
afterEach(() => database.asOwner(alice, () => database.db.delete(habitsTable)))
afterAll(async () => {
  await database.db
    .delete(usersTable)
    .where(inArray(usersTable.id, [alice, bob]))
  await app.close()
})

it('adds, renames and erases a habit', async () => {
  expect((await as(alice, 'POST', '', { name: 'Lire' })).statusCode).toBe(204)
  const [created] = (await board(alice)).habits
  expect(created).toEqual({
    id: expect.any(String) as string,
    name: 'Lire',
    week: Array.from({ length: 7 }, () => false),
    streak: 0,
    best: 0,
  })
  await as(alice, 'PATCH', `/${created.id}`, { name: 'Lire dix pages' })
  expect((await board(alice)).habits[0].name).toBe('Lire dix pages')
  await as(alice, 'DELETE', `/${created.id}`)
  expect((await board(alice)).habits).toEqual([])
})

it('keeps a day once, and forgets it', async () => {
  const id = await habit()
  const path = `/${id}/days/${ago(0)}`
  for (const method of ['PUT', 'PUT'] as const)
    expect((await as(alice, method, path)).statusCode).toBe(204)
  const { habits, today, days, month } = await board(alice)
  expect(days[today]).toBe(ago(0))
  expect(habits[0]).toMatchObject({ streak: 1, best: 1 })
  expect(habits[0].week).toEqual(days.map((_, i) => i === today))
  const [year, number, date] = ago(0).split('-').map(Number)
  expect(month).toEqual(
    Array.from({ length: new Date(year, number, 0).getDate() }, (_, i) =>
      i === date - 1 ? 1 : 0,
    ),
  )
  await as(alice, 'DELETE', path)
  expect((await board(alice)).habits[0]).toMatchObject({ streak: 0, best: 0 })
})

it.each([
  ['today and the days before', [0, 1, 2, 5, 6], 3, 3],
  ['a day not over yet does not end it', [1, 2, 3], 3, 3],
  ['a missed day ends it', [2, 3, 4, 5], 0, 4],
  ['the best one stays', [0, 10, 11, 12, 13], 1, 4],
])('counts the streak: %s', async (_, days, streak, best) => {
  await habit(...days)
  expect((await board(alice)).habits[0]).toMatchObject({ streak, best })
})

it("follows the user's clock", async () => {
  const [east, west] = await Promise.all([
    board(alice, 'Pacific/Kiritimati'),
    board(alice, 'Pacific/Pago_Pago'),
  ])
  expect(east.days[east.today] > west.days[west.today]).toBe(true)
  expect(new Date(east.days[0]).getUTCDay()).toBe(1)
  const id = await habit()
  const day = east.days[east.today]
  expect((await as(alice, 'PUT', `/${id}/days/${day}`)).statusCode).toBe(204)
})

it.each([ago(-3), '2026-02-30', '2026-1-1', 'demain'])(
  'refuses the day %s',
  async (day) => {
    const id = await habit()
    const res = await as(alice, 'PUT', `/${id}/days/${day}`)
    expect(res.statusCode).toBe(400)
  },
)

it("answers 404 for someone else's habit", async () => {
  const id = await habit(0)
  const answers = await Promise.all([
    as(bob, 'PATCH', `/${id}`, { name: 'x' }),
    as(bob, 'DELETE', `/${id}`),
    as(bob, 'PUT', `/${id}/days/${ago(0)}`),
    as(bob, 'DELETE', `/${id}/days/${ago(0)}`),
  ])
  expect(answers.map(({ statusCode }) => statusCode)).toEqual([
    404, 404, 404, 404,
  ])
  expect((await board(bob)).habits).toEqual([])
  expect((await board(alice)).habits[0].streak).toBe(1)
})

it.each([
  ['an empty name', '23514', () => habitsTable, () => ({ name: '' })],
  [
    'a day ahead',
    '23514',
    () => habitDaysTable,
    (habitId: string) => ({ habitId, day: ago(-3) }),
  ],
  [
    'the same day twice',
    '23505',
    () => habitDaysTable,
    (habitId: string) => ({ habitId, day: ago(1) }),
  ],
])('refuses %s in the database', async (_, code, table, values) => {
  const id = await habit(1)
  await expect(
    database.asOwner(alice, () =>
      database.db.insert(table()).values(values(id) as never),
    ),
  ).rejects.toMatchObject({ cause: { code } })
})

it("refuses a day on someone else's habit in the database", async () => {
  const habitId = await habit()
  await expect(
    database.asOwner(bob, () =>
      database.db.insert(habitDaysTable).values({ habitId, day: ago(0) }),
    ),
  ).rejects.toMatchObject({ cause: { code: '23503' } })
})

it('gives the demo the streaks it announces', () => {
  expect(demoDays(true, 3, 2).slice(0, 5)).toEqual([0, 1, 2, 5, 7])
  expect(demoDays(false, 0, 3).slice(0, 3)).toEqual([2, 4, 5])
})
