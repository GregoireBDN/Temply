import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { eq, inArray } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { AppModule } from '../app.module'
import { SessionsService } from '../auth/sessions.service'
import { configureApp } from '../config/configure-app'
import { DatabaseService } from '../database/database.service'
import {
  notificationQueueTable,
  notificationSettingsTable,
  pushDevicesTable,
  quietHoursTable,
  usersTable,
} from '../database/schema'
import { EmailService } from '../email'
import type { NotificationKind } from './notification-kinds'
import { NotificationSender } from './notification-sender.service'
import type { NotificationSettingsDto } from './notification.dto'
import { NotificationService } from './notification.service'
import { WEB_PUSH_SEND, type WebPushSend } from './web-push.service'

/** The whole engine on the real test database; only the network is fake. */

vi.mock('../config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

/** Far ahead, so what `notify` queues today is due. 12:00 and 23:00 in Paris. */
const NOON = new Date('2099-01-10T11:00:00Z')
const NIGHT = new Date('2099-01-10T22:00:00Z')
const MORNING = new Date('2099-01-11T07:00:00Z')

const message = { title: 'Nouveau', body: 'Un essai', url: '/profile' }
const browser = (name: string) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
  p256dh: 'p'.repeat(87),
  auth: 'a'.repeat(22),
})

describe('Notifications', () => {
  const push = vi.fn<WebPushSend>()
  const sendNotification = vi.fn<EmailService['sendNotification']>()
  let app: NestFastifyApplication
  let database: DatabaseService
  let sender: NotificationSender
  let sessions: SessionsService
  let alice: string
  let bob: string

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(WEB_PUSH_SEND)
      .useValue(push)
      .compile()
    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    )
    await configureApp(app)
    await app.init()
    await app.getHttpAdapter().getInstance().ready()
    database = module.get(DatabaseService)
    sender = module.get(NotificationSender)
    sessions = module.get(SessionsService, { strict: false })
    vi.spyOn(
      module.get(EmailService, { strict: false }),
      'sendNotification',
    ).mockImplementation(sendNotification)
  })
  afterAll(() => app.close())

  beforeEach(async () => {
    push.mockReset().mockResolvedValue({ statusCode: 201 })
    sendNotification.mockReset().mockResolvedValue()
    const users = await database.db
      .insert(usersTable)
      .values(
        ['alice', 'bob'].map((name) => ({
          email: `${name}-${crypto.randomUUID()}@temply.test`,
          name,
          emailVerifiedAt: new Date(),
        })),
      )
      .returning({ id: usersTable.id })
    ;[alice, bob] = users.map(({ id }) => id)
  })
  afterEach(() =>
    database.db.delete(usersTable).where(inArray(usersTable.id, [alice, bob])),
  )

  const notify = (user: string, kind: NotificationKind = 'new_sign_in') =>
    database.asOwner(user, () =>
      app.get(NotificationService, { strict: false }).notify(kind, message),
    )

  /** A signed-in device, calling the API. */
  async function signIn(user: string, device = 'Safari · Mac') {
    const tokens = await sessions.start(user, device)
    const call = async (
      method: 'GET' | 'PUT' | 'POST' | 'DELETE',
      path: string,
      payload?: object,
    ) =>
      app.inject({
        method,
        url: `/api/notifications/${path}`,
        payload,
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      })
    return {
      ...tokens,
      call,
      settings: async () =>
        (await call('GET', 'settings')).json<NotificationSettingsDto>(),
    }
  }

  const pushedTo = () =>
    push.mock.calls.map(([{ endpoint }]) => endpoint.split('/').at(-1))

  it('sends once, to every device of its owner only and by email', async () => {
    for (const [user, name] of [
      [alice, 'mac'],
      [alice, 'phone'],
      [bob, 'bob'],
    ]) {
      const { call } = await signIn(user)
      expect(
        (await call('PUT', 'device/browser', browser(name))).statusCode,
      ).toBe(204)
    }
    await notify(alice)
    // Two servers at the same time.
    await Promise.all([sender.run(NOON), sender.run(NOON)])
    await sender.run(NOON)

    expect(pushedTo().sort()).toEqual(['mac', 'phone'])
    expect(JSON.parse(push.mock.calls[0][1])).toEqual(message)
    expect(sendNotification).toHaveBeenCalledTimes(1)
    expect(sendNotification).toHaveBeenCalledWith(
      expect.stringMatching(/^alice-/),
      { ...message, url: 'http://localhost:3000/profile' },
    )
  })

  it('sends nothing during the quiet hours, then everything after', async () => {
    const { call } = await signIn(alice)
    await call('PUT', 'device/browser', browser('mac'))
    await notify(alice)
    await notify(alice, 'account_security')
    await sender.run(NIGHT)
    await sender.run(new Date(MORNING.getTime() - 1))
    expect(push).not.toHaveBeenCalled()
    expect(sendNotification).not.toHaveBeenCalled()

    await sender.run(MORNING)
    expect(push).toHaveBeenCalledTimes(2)
    expect(sendNotification).toHaveBeenCalledTimes(2)
  })

  it('follows new quiet hours for what already waits', async () => {
    const { call, settings } = await signIn(alice)
    await notify(alice)
    await sender.run(NIGHT)
    const { quietHours } = await settings()
    const off = { ...quietHours, enabled: false }
    expect((await call('PUT', 'settings/quiet-hours', off)).statusCode).toBe(
      204,
    )
    expect((await settings()).quietHours).toEqual(off)
    await sender.run(NIGHT)
    expect(sendNotification).toHaveBeenCalledTimes(1)
  })

  it('sends a kind that is off nowhere, even when turned off while it waits', async () => {
    const { call, settings } = await signIn(alice)
    await call('PUT', 'device/browser', browser('mac'))
    await notify(alice)
    await call('PUT', 'settings/kinds/new_sign_in', {
      push: false,
      email: false,
    })
    await sender.run(NOON)
    expect(push).not.toHaveBeenCalled()
    expect(sendNotification).not.toHaveBeenCalled()
    expect((await settings()).kinds).toContainEqual({
      kind: 'new_sign_in',
      label: 'Nouvelle connexion',
      push: false,
      email: false,
      emailLocked: false,
    })

    // The other kinds still go, and it can come back on one side only.
    await notify(alice, 'account_security')
    await call('PUT', 'settings/kinds/new_sign_in', {
      push: true,
      email: false,
    })
    await notify(alice)
    await sender.run(NOON)
    expect(push).toHaveBeenCalledTimes(2)
    expect(sendNotification).toHaveBeenCalledTimes(1)
  })

  it('keeps the security emails on, in the API and in the database', async () => {
    const { call } = await signIn(alice)
    const off = { push: false, email: false }
    const res = await call('PUT', 'settings/kinds/account_security', off)
    expect(res.statusCode).toBe(400)
    await expect(
      database.asOwner(alice, () =>
        database.db
          .insert(notificationSettingsTable)
          .values({ kind: 'account_security', ...off }),
      ),
    ).rejects.toMatchObject({ cause: { code: '23514' } })
  })

  it('never writes to an address that was not confirmed', async () => {
    await database.db
      .update(usersTable)
      .set({ emailVerifiedAt: null })
      .where(eq(usersTable.id, alice))
    await notify(alice)
    await sender.run(NOON)
    expect(sendNotification).not.toHaveBeenCalled()
  })

  it('stops a device with its session', async () => {
    const mac = await signIn(alice)
    const phone = await signIn(alice)
    await mac.call('PUT', 'device/browser', browser('mac'))
    await phone.call('PUT', 'device/browser', browser('phone'))
    expect((await mac.settings()).thisDevice).toBe(true)
    await sessions.endByToken(phone.refreshToken)
    await notify(alice)
    await sender.run(NOON)
    expect(pushedTo()).toEqual(['mac'])

    await mac.call('DELETE', 'device')
    expect((await mac.settings()).thisDevice).toBe(false)
    await notify(alice)
    await sender.run(NOON)
    expect(push).toHaveBeenCalledTimes(1)
  })

  it('pushes to a phone through Expo, until it signs out', async () => {
    const expo = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () =>
        Response.json({ data: [{ status: 'ok' }] }),
      )
    const phone = await signIn(alice)
    const token = 'ExponentPushToken[abc]'
    expect(
      (await phone.call('PUT', 'device/phone', { token })).statusCode,
    ).toBe(204)
    await notify(alice)
    await sender.run(NOON)
    await sessions.endByToken(phone.refreshToken)
    await notify(alice)
    await sender.run(NOON)
    expect(expo).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
    expo.mockRestore()
  })

  it('gives a shared browser to the last account signed in', async () => {
    const first = await signIn(alice)
    const second = await signIn(bob)
    await first.call('PUT', 'device/browser', browser('shared'))
    await second.call('PUT', 'device/browser', browser('shared'))
    expect((await first.settings()).thisDevice).toBe(false)
    expect((await second.settings()).thisDevice).toBe(true)
  })

  it('forgets a device that is gone, and still sends the email', async () => {
    const { call, settings } = await signIn(alice)
    await call('PUT', 'device/browser', browser('mac'))
    push.mockRejectedValue(Object.assign(new Error(), { statusCode: 410 }))
    await notify(alice)
    await sender.run(NOON)
    expect(sendNotification).toHaveBeenCalledTimes(1)
    expect((await settings()).thisDevice).toBe(false)
  })

  it('tries a device at once, quiet hours or not', async () => {
    const { call } = await signIn(alice)
    expect((await call('POST', 'device/test')).statusCode).toBe(404)
    await call('PUT', 'device/browser', browser('mac'))
    expect((await call('POST', 'device/test')).json()).toEqual({ sent: true })
    push.mockRejectedValue(new Error())
    expect((await call('POST', 'device/test')).json()).toEqual({ sent: false })
  })

  it('tells about a sign-in from a new device only', async () => {
    const titles = () =>
      database.asOwner(alice, async () =>
        (await database.db.select().from(notificationQueueTable)).map(
          ({ body }) => body,
        ),
      )
    await sessions.start(alice, 'Safari · Mac')
    await sessions.start(alice, 'Safari · Mac')
    expect(await titles()).toEqual([])
    await sessions.start(alice, 'Chrome · Android')
    expect(await titles()).toEqual([
      'Chrome · Android. Ce n’est pas vous ? Déconnectez cet appareil.',
    ])
  })

  it.each([
    ['settings/kinds/unknown', { push: true, email: true }],
    ['settings/kinds/new_sign_in', { push: 'yes', email: true }],
    ['device/phone', { token: 'https://localhost/x' }],
    ['device/browser', { ...browser('x'), endpoint: 'https://localhost/x' }],
    ...[
      { startMinute: 1440 },
      { startMinute: 480 },
      { timeZone: 'Paris' },
      { endMinute: 1.5 },
    ].map((wrong): [string, object] => [
      'settings/quiet-hours',
      {
        enabled: true,
        startMinute: 1320,
        endMinute: 480,
        timeZone: 'Europe/Paris',
        ...wrong,
      },
    ]),
  ])('refuses %s with %j', async (path, body) => {
    const { call } = await signIn(alice)
    expect((await call('PUT', path, body)).statusCode).toBe(400)
  })

  it.each([
    [
      'the same start and end',
      () =>
        database.db.insert(quietHoursTable).values({
          enabled: true,
          startMinute: 60,
          endMinute: 60,
          timeZone: 'Europe/Paris',
        }),
    ],
    [
      'a link to another site',
      () =>
        database.db
          .insert(notificationQueueTable)
          .values({ ...message, kind: 'new_sign_in', url: '//evil.test' }),
    ],
    [
      'an empty title',
      () =>
        database.db
          .insert(notificationQueueTable)
          .values({ ...message, kind: 'new_sign_in', title: '' }),
    ],
    [
      'a browser without its keys',
      () =>
        database.db.insert(pushDevicesTable).values({
          sessionId: crypto.randomUUID(),
          address: 'https://fcm.googleapis.com/x',
        }),
    ],
    [
      'half of the keys',
      () =>
        database.db.insert(pushDevicesTable).values({
          sessionId: crypto.randomUUID(),
          address: 'https://fcm.googleapis.com/x',
          p256dh: 'p',
        }),
    ],
  ])('has a database that refuses %s', async (_, write) => {
    await expect(database.asOwner(alice, write)).rejects.toMatchObject({
      cause: { code: '23514' },
    })
  })
})
