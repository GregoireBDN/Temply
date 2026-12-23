import type { client as defaultClient } from './generated/client.gen'

/**
 * Transparent session renewal, shared by the web and mobile apps.
 *
 * Access tokens live 15 minutes. When a request comes back `401`, the session
 * is renewed once and the request is replayed. Requests that fail together
 * share a single renewal: the refresh token rotates at each use, and using the
 * old one twice would end the session.
 */

/**
 * Endpoints where a 401 is a genuine refusal (wrong password, no session)
 * rather than an expired access token: replaying them makes no sense.
 */
const NO_RETRY = /\/api\/auth\/(native\/)?(refresh|login|second-step|register|logout)$/

export interface SessionRefreshOptions {
  /** Renews the session; false when it is over. */
  renew: () => Promise<boolean>
  /** Adapts the replayed request, e.g. to carry the new token. */
  prepareReplay?: (request: Request) => Request | Promise<Request>
}

export function installSessionRefresh(
  client: Pick<typeof defaultClient, 'interceptors'>,
  { renew, prepareReplay }: SessionRefreshOptions,
): void {
  /** Clones taken before the body is consumed, so a 401 can be replayed. */
  const replayable = new WeakMap<Request, Request>()
  let inFlight: Promise<boolean> | null = null

  const renewOnce = () => {
    inFlight ??= renew()
      .catch(() => false)
      .finally(() => {
        inFlight = null
      })
    return inFlight
  }

  client.interceptors.request.use((request) => {
    replayable.set(request, request.clone())
    return request
  })

  client.interceptors.response.use(async (response, request) => {
    const replay = replayable.get(request)
    replayable.delete(request)
    if (
      response.status !== 401 ||
      !replay ||
      NO_RETRY.test(new URL(request.url).pathname)
    ) {
      return response
    }
    if (!(await renewOnce())) return response
    // Raw fetch: going through the interceptors again could loop.
    return fetch(prepareReplay ? await prepareReplay(replay) : replay)
  })
}
