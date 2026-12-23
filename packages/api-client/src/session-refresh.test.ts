import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createClient } from './generated/client'
import { installSessionRefresh } from './session-refresh'

const BASE = 'http://api.test'

/** An API whose access token `old` has expired and `new` works. */
function fakeApi(request: Request): Response {
  const ok = request.headers.get('authorization') === 'Bearer new'
  return Response.json({ ok }, { status: ok ? 200 : 401 })
}

describe('installSessionRefresh', () => {
  let token: string
  const renew = vi.fn(async () => {
    token = 'new'
    return true
  })
  const fetchMock = vi.fn(async (input: Request) => fakeApi(input))

  function setup() {
    const client = createClient({ baseUrl: BASE, fetch: fetchMock as never })
    client.interceptors.request.use((request) => {
      request.headers.set('authorization', `Bearer ${token}`)
      return request
    })
    installSessionRefresh(client, {
      renew,
      prepareReplay: (request) => {
        request.headers.set('authorization', `Bearer ${token}`)
        return request
      },
    })
    return client
  }

  beforeEach(() => {
    token = 'old'
    vi.clearAllMocks()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('renews an expired session and replays the request with its body', async () => {
    const res = await setup().patch({
      url: '/api/profile',
      body: { name: 'New' },
      headers: { 'Content-Type': 'application/json' },
    })
    expect(res.data).toEqual({ ok: true })
    expect(renew).toHaveBeenCalledOnce()
    expect(await fetchMock.mock.calls[1][0].text()).toContain('New')
  })

  it('renews once for requests that fail together', async () => {
    const client = setup()
    const all = await Promise.all(
      [1, 2, 3].map((n) => client.get({ url: `/api/things/${n}` })),
    )
    expect(all.every((res) => res.response?.status === 200)).toBe(true)
    expect(renew).toHaveBeenCalledOnce()
  })

  it.each([
    '/api/auth/login',
    '/api/auth/native/second-step',
    '/api/auth/refresh',
  ])('never replays %s', async (url) => {
    const res = await setup().post({ url })
    expect(res.response?.status).toBe(401)
    expect(renew).not.toHaveBeenCalled()
  })

  it('gives the 401 back when the session is over', async () => {
    renew.mockResolvedValueOnce(false)
    const res = await setup().get({ url: '/api/auth/me' })
    expect(res.response?.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
