// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveSession } from './server-session'

const API = 'http://api.test'
const user = { id: '1', name: 'Ada', email: 'ada@temply.test' }

const fetchMock = vi.fn<(request: Request) => Promise<Response>>()
vi.stubGlobal('fetch', fetchMock)

/** The API knows `token=new` only; `renew` answers the refresh. */
function api(renew: () => Response) {
  fetchMock.mockImplementation((request) => {
    if (request.url === `${API}/api/auth/refresh`)
      return Promise.resolve(renew())
    const known = request.headers.get('cookie')?.includes('token=new')
    return Promise.resolve(
      known ? Response.json(user) : Response.json({}, { status: 401 }),
    )
  })
}

function renewed() {
  const headers = new Headers()
  headers.append('set-cookie', 'token=new; Path=/; HttpOnly')
  headers.append('set-cookie', 'refresh_token=r2; Path=/; HttpOnly')
  return Response.json({ success: true }, { headers })
}

const expired = { cookie: 'theme=dark; token=old; refresh_token=r1' }

describe('resolveSession', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('renews an expired session and hands the new cookies over', async () => {
    api(renewed)
    const session = await resolveSession(API, expired)
    expect(session.user).toEqual(user)
    expect(session.setCookies).toHaveLength(2)
    const last = fetchMock.mock.lastCall?.[0]
    expect(last?.headers.get('cookie')).toBe(
      'theme=dark; token=new; refresh_token=r2',
    )
  })

  it('does not renew a session still valid, or one that never was', async () => {
    api(renewed)
    await expect(
      resolveSession(API, { cookie: 'token=new; refresh_token=r1' }),
    ).resolves.toEqual({ user, setCookies: [] })
    await expect(
      resolveSession(API, { cookie: 'theme=dark' }),
    ).resolves.toEqual({ user: null, setCookies: [] })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('says signed out only when the API says so', async () => {
    api(() => Response.json({}, { status: 401 }))
    await expect(resolveSession(API, expired)).resolves.toEqual({
      user: null,
      setCookies: [],
    })

    api(() => Response.json({}, { status: 503 }))
    await expect(resolveSession(API, expired)).rejects.toThrow()
  })
})
