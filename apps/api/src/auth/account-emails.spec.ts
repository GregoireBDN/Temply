import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { eq, sql } from 'drizzle-orm'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { AppModule } from '../app.module'
import { configureApp } from '../config/configure-app'
import { DatabaseService } from '../database/database.service'
import { EmailService } from '../email/email.service'
import { usersTable } from '../user/user.schema'
import { AccountEmailsService } from './account-emails.service'
import { CODE_MAX_ATTEMPTS } from './auth.constants'
import {
  emailVerificationTokensTable as verificationTable,
  passwordResetTokensTable as resetTable,
} from './auth.schema'
import type { SessionTokens } from './sessions.service'

/** Links and codes sent by email, on the real test database. */

vi.mock('../config/logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../config/logger')>()),
  loggerParams: { pinoHttp: { level: 'silent' } },
}))

const PASSWORD = 'correct-horse-battery'
const NEW_PASSWORD = 'another-long-password'
const email = { sendEmailVerification: vi.fn(), sendPasswordReset: vi.fn() }

/** What the person reads in the last email of this kind. */
function lastEmail(kind: keyof typeof email) {
  const [, url, code] = email[kind].mock.lastCall as [string, string, string]
  return { token: new URL(url).searchParams.get('token')!, code }
}

/** Always another code than the right one. */
const wrong = (code: string) =>
  ((Number(code) + 1) % 1_000_000).toString().padStart(6, '0')

describe('Links and codes sent by email', () => {
  let app: NestFastifyApplication
  let db: DatabaseService['db']
  let service: AccountEmailsService
  let user: { id: string; email: string }
  let session: SessionTokens
  let count = 0
  const run = Date.now()

  const post = (path: string, payload: object, token?: string) =>
    app.inject({
      method: 'POST',
      url: `/api/auth/${path}`,
      payload,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      // One address per account: these tests are about the codes' own limits.
      remoteAddress: `10.0.0.${count}`,
    })
  const isVerified = async () => {
    const [row] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, user.id))
    return row.emailVerifiedAt !== null
  }
  const reset = (code: string, password = NEW_PASSWORD) =>
    service.resetPasswordWithCode({ email: user.email, code, password })

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailService)
      .useValue(email)
      .compile()
    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    )
    await configureApp(app)
    await app.init()
    await app.getHttpAdapter().getInstance().ready()
    db = module.get(DatabaseService).db
    service = module.get(AccountEmailsService)
  })

  beforeEach(async () => {
    count += 1
    const address = `codes-${run}-${count}@temply.test`
    const res = await post('native/register', {
      email: address,
      name: 'Codes',
      password: PASSWORD,
    })
    session = res.json()
    const [row] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, address))
    user = row
  })

  afterAll(async () => {
    await db.delete(usersTable).where(sql`email like ${`codes-${run}-%`}`)
    await app.close()
  })

  it('stores neither the link nor the code in clear', async () => {
    const { token, code } = lastEmail('sendEmailVerification')
    expect(token).toMatch(/^[a-f0-9]{64}$/)
    expect(code).toMatch(/^\d{6}$/)
    const [row] = await db
      .select()
      .from(verificationTable)
      .where(eq(verificationTable.userId, user.id))
    expect(JSON.stringify(row)).not.toContain(token)
    expect([row.codeHash, row.tokenHash]).not.toContain(code)
  })

  it('confirms the address with the link, once', async () => {
    const { token, code } = lastEmail('sendEmailVerification')
    await service.verifyEmail(token)
    expect(await isVerified()).toBe(true)
    await expect(service.verifyEmail(token)).rejects.toThrow('expired')
    await expect(service.verifyEmailWithCode(user.id, code)).rejects.toThrow()
  })

  it('refuses an unknown or expired link', async () => {
    const { token } = lastEmail('sendEmailVerification')
    await expect(service.verifyEmail('unknown')).rejects.toThrow('expired')
    await db
      .update(verificationTable)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(verificationTable.userId, user.id))
    await expect(service.verifyEmail(token)).rejects.toThrow('expired')
    expect(await isVerified()).toBe(false)
  })

  it('confirms the address with the code, for the signed-in account only', async () => {
    const { code } = lastEmail('sendEmailVerification')
    expect((await post('verify-email/code', { code })).statusCode).toBe(401)
    const { accessToken } = session
    const refused = await post(
      'verify-email/code',
      { code: wrong(code) },
      accessToken,
    )
    expect(refused.statusCode).toBe(400)
    expect(await isVerified()).toBe(false)
    const accepted = await post('verify-email/code', { code }, accessToken)
    expect(accepted.statusCode).toBe(200)
    expect(await isVerified()).toBe(true)
  })

  it('sends a new email, whose code replaces the previous one', async () => {
    const first = lastEmail('sendEmailVerification')
    await service.resendVerification(user.id)
    const second = lastEmail('sendEmailVerification')
    if (first.code !== second.code)
      await expect(
        service.verifyEmailWithCode(user.id, first.code),
      ).rejects.toThrow()
    await service.verifyEmailWithCode(user.id, second.code)
    await expect(service.verifyEmail(first.token)).rejects.toThrow('expired')
    await expect(service.resendVerification(user.id)).rejects.toThrow('already')
  })

  it('changes the password with the code, and ends every session', async () => {
    await post('forgot-password', { email: user.email })
    const { code } = lastEmail('sendPasswordReset')
    const res = await post('reset-password/code', {
      email: user.email,
      code,
      password: NEW_PASSWORD,
    })
    expect(res.statusCode).toBe(200)

    const signIn = (password: string) =>
      post('native/login', { email: user.email, password })
    expect((await signIn(PASSWORD)).statusCode).toBe(401)
    expect((await signIn(NEW_PASSWORD)).statusCode).toBe(200)
    const { refreshToken } = session
    expect((await post('native/refresh', { refreshToken })).statusCode).toBe(
      401,
    )
    await expect(reset(code)).rejects.toThrow('expired')
  })

  it('changes the password with the link, once', async () => {
    await service.forgotPassword({ email: user.email })
    const { token } = lastEmail('sendPasswordReset')
    await service.resetPassword(token, NEW_PASSWORD)
    await expect(service.resetPassword(token, PASSWORD)).rejects.toThrow(
      'expired',
    )
  })

  it('answers the same for an unknown email and a wrong code', async () => {
    await service.forgotPassword({ email: user.email })
    const { code } = lastEmail('sendPasswordReset')
    const answers = await Promise.all(
      [user.email, `nobody-${run}@temply.test`].map((address) =>
        post('reset-password/code', {
          email: address,
          code: wrong(code),
          password: NEW_PASSWORD,
        }),
      ),
    )
    expect(answers[0].statusCode).toBe(400)
    expect(answers[1].statusCode).toBe(400)
    expect(answers[1].json().message).toEqual(answers[0].json().message)
  })

  it('sends nothing to an unknown email or an account without a password', async () => {
    email.sendPasswordReset.mockClear()
    await db
      .update(usersTable)
      .set({ passwordHash: null })
      .where(eq(usersTable.id, user.id))
    await service.forgotPassword({ email: user.email })
    await service.forgotPassword({ email: `nobody-${run}@temply.test` })
    expect(email.sendPasswordReset).not.toHaveBeenCalled()
  })

  it('refuses even the right code after too many tries, sent all at once', async () => {
    await service.forgotPassword({ email: user.email })
    const { code, token } = lastEmail('sendPasswordReset')
    const tries = Array.from({ length: CODE_MAX_ATTEMPTS * 2 }, () =>
      reset(wrong(code)),
    )
    const results = await Promise.allSettled(tries)
    expect(results.every((r) => r.status === 'rejected')).toBe(true)
    await expect(reset(code)).rejects.toThrow('expired')

    // The link still works: nobody can lock someone out by guessing.
    await service.resetPassword(token, NEW_PASSWORD)
  })

  it('refuses every code of the day after 20 tries, whatever the number of emails', async () => {
    for (let sent = 0; sent < 4; sent++) {
      await service.forgotPassword({ email: user.email })
      const { code } = lastEmail('sendPasswordReset')
      for (let i = 0; i < CODE_MAX_ATTEMPTS; i++)
        await expect(reset(wrong(code))).rejects.toThrow()
    }
    await service.forgotPassword({ email: user.email })
    await expect(reset(lastEmail('sendPasswordReset').code)).rejects.toThrow()
  })

  it('still opens the account, and tells nothing, when emails are down', async () => {
    const down = new Error('SMTP unreachable')
    email.sendEmailVerification.mockRejectedValueOnce(down)
    email.sendPasswordReset.mockRejectedValueOnce(down)
    const signUp = await post('native/register', {
      email: `down-${user.email}`,
      name: 'Down',
      password: PASSWORD,
    })
    expect(signUp.statusCode).toBe(201)
    const forgot = await post('forgot-password', { email: user.email })
    expect(forgot.statusCode).toBe(200)
    await db
      .delete(usersTable)
      .where(eq(usersTable.email, `down-${user.email}`))
  })

  it('refuses an expired code', async () => {
    await service.forgotPassword({ email: user.email })
    await db
      .update(resetTable)
      .set({ codeExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(resetTable.userId, user.id))
    await expect(reset(lastEmail('sendPasswordReset').code)).rejects.toThrow()
  })

  it.each([
    ['verification', verificationTable],
    ['reset', resetTable],
  ])('the database refuses an impossible %s code', async (_name, table) => {
    const row = () => ({
      userId: user.id,
      tokenHash: crypto.randomUUID(),
      expiresAt: new Date(),
    })
    const refused = (constraint: string) => ({
      cause: { constraint_name: expect.stringContaining(constraint) },
    })
    await expect(
      db
        .insert(table)
        .values({ ...row(), codeAttempts: CODE_MAX_ATTEMPTS + 1 }),
    ).rejects.toMatchObject(refused('_attempts'))
    await expect(
      db.insert(table).values({ ...row(), codeHash: 'x' }),
    ).rejects.toMatchObject(refused('_code_expires'))
  })
})
