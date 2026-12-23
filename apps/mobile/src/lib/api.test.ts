import { client } from '@temply/api-client'
import * as api from './api'
import * as tokens from './session-tokens'

/** A server whose access tokens expire, and that may be unreachable. */
const server = {
  online: true,
  validAccess: 'access-1',
  validRefresh: 'refresh-1',
  renewals: 0,
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

async function fakeFetch(request: Request): Promise<Response> {
  if (!server.online) throw new TypeError('Network request failed')
  const path = new URL(request.url).pathname
  const pair = () => ({
    accessToken: server.validAccess,
    refreshToken: server.validRefresh,
  })
  if (path.endsWith('/native/login')) {
    const { password } = JSON.parse(await request.text())
    if (password === 'with-app') return json({ challenge: 'abc' })
    return password === 'good' ? json({ session: pair() }) : json({}, 401)
  }
  if (path.endsWith('/native/second-step')) {
    const { challenge, code } = JSON.parse(await request.text())
    if (challenge !== 'abc') return json({}, 401)
    return code === '123456' ? json(pair()) : json({}, 400)
  }
  if (path.endsWith('/native/refresh')) {
    const { refreshToken } = JSON.parse(await request.text())
    if (refreshToken !== server.validRefresh) return json({}, 401)
    server.renewals += 1
    server.validAccess = `access-${server.renewals + 1}`
    server.validRefresh = `refresh-${server.renewals + 1}`
    return json(pair())
  }
  return request.headers.get('Authorization') === `Bearer ${server.validAccess}`
    ? json({ name: 'Camille' })
    : json({}, 401)
}

const onEnd = jest.fn()

beforeEach(async () => {
  Object.assign(server, {
    online: true,
    validAccess: 'access-1',
    validRefresh: 'refresh-1',
    renewals: 0,
  })
  onEnd.mockClear()
  client.setConfig({ fetch: fakeFetch as typeof fetch })
  global.fetch = fakeFetch as typeof fetch
  api.setSessionEndHandler(onEnd)
  tokens.clear()
})

const credentials = { email: 'a@temply.test', password: 'good' }

it('signs in and keeps the session in the keychain', async () => {
  expect(await api.signIn(credentials)).toEqual({ ok: true })
  expect(tokens.refreshToken()).toBe('refresh-1')
  expect(await api.loadUser()).toMatchObject({ name: 'Camille' })
})

it('opens the session after the code only, when the account asks for one', async () => {
  const first = await api.signIn({ ...credentials, password: 'with-app' })
  expect(first).toEqual({ ok: false, challenge: 'abc' })
  expect(tokens.refreshToken()).toBeNull()

  const finish = (challenge: string, code: string) =>
    api.finishSignIn({ challenge, code })
  expect(await finish('abc', '000000')).toMatchObject({
    message: 'Code incorrect.',
  })
  expect(await finish('old', '123456')).toMatchObject({
    message: 'Trop de temps a passé. Reconnectez-vous.',
  })
  expect(await finish('abc', '123456')).toEqual({ ok: true })
  expect(tokens.refreshToken()).toBe('refresh-1')
})

it('explains a refusal and a missing network differently', async () => {
  const wrong = await api.signIn({ ...credentials, password: 'bad' })
  server.online = false
  const offline = await api.signIn(credentials)
  expect(wrong).toMatchObject({ message: expect.stringContaining('incorrect') })
  expect(offline).toMatchObject({ message: expect.stringContaining('joindre') })
})

it('renews once when several requests fail together', async () => {
  await api.signIn(credentials)
  server.validAccess = 'expired-on-the-server'
  const users = await Promise.all([api.loadUser(), api.loadUser()])
  expect(users).toEqual([{ name: 'Camille' }, { name: 'Camille' }])
  expect(server.renewals).toBe(1)
  expect(tokens.refreshToken()).toBe('refresh-2')
})

it('keeps the session when the network is down', async () => {
  await api.signIn(credentials)
  server.online = false
  expect(await api.loadUser()).toBe('offline')
  expect(tokens.refreshToken()).toBe('refresh-1')
  expect(onEnd).not.toHaveBeenCalled()
})

it('ends the session when the server refuses to renew it', async () => {
  await api.signIn(credentials)
  server.validAccess = 'x'
  server.validRefresh = 'revoked'
  expect(await api.loadUser()).toBeNull()
  expect(tokens.refreshToken()).toBeNull()
  expect(onEnd).toHaveBeenCalledTimes(1)
})

it('signs out at once, even offline', async () => {
  await api.signIn(credentials)
  server.online = false
  await api.signOut()
  expect(tokens.refreshToken()).toBeNull()
})
