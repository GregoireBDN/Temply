import {
  authControllerMe,
  authControllerRefresh,
  createClient,
} from '@temply/api-client'
import type { UserDto } from '@temply/api-client'

const UNAUTHORIZED = 401
const REFRESH_COOKIE = 'refresh_token'

export interface ServerSession {
  user: UserDto | null
  /** `Set-Cookie` values the browser must receive when the session was renewed. */
  setCookies: string[]
}

/** The request's cookies, with those the API just changed. */
function withNewCookies(header: string, setCookies: string[]): string {
  const cookies = new Map(
    [...header.split(';'), ...setCookies.map((c) => c.split(';')[0])]
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair) => {
        const at = pair.indexOf('=')
        return [pair.slice(0, at), pair.slice(at + 1)] as const
      }),
  )
  return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
}

/**
 * Who is signed in, for a page rendered by the server. An access token lives 15
 * minutes: once expired, the session is renewed here, as the browser would do,
 * so a reload never goes through the sign-in page.
 *
 * Throws when the API gives no clear answer: a failure is not a sign-out.
 */
export async function resolveSession(
  apiUrl: string,
  headers: { cookie: string; 'x-forwarded-for'?: string },
): Promise<ServerSession> {
  const client = createClient({ baseUrl: apiUrl })
  const me = async (cookie: string) => {
    const { data, response } = await authControllerMe({
      client,
      headers: { ...headers, cookie },
    })
    if (data) return data
    if (response?.status === UNAUTHORIZED) return null
    throw new Error('The API did not say who is signed in')
  }

  const user = await me(headers.cookie)
  if (user || !headers.cookie.includes(`${REFRESH_COOKIE}=`))
    return { user, setCookies: [] }

  const { response } = await authControllerRefresh({ client, headers })
  const setCookies = response?.headers.getSetCookie() ?? []
  if (response?.ok) {
    const cookie = withNewCookies(headers.cookie, setCookies)
    return { user: await me(cookie), setCookies }
  }
  if (response?.status === UNAUTHORIZED) return { user: null, setCookies: [] }
  throw new Error('The API did not renew the session')
}
