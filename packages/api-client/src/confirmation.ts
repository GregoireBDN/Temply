import type { client as defaultClient } from './generated/client.gen'

/** The API's own words (`AUTH_ERRORS.CONFIRMATION_REQUIRED`). */
const CONFIRMATION_REQUIRED = 'Confirmation required'

async function asksConfirmation(response: Response): Promise<boolean> {
  if (response.status !== 403) return false
  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as { message?: string[] } | null
  return body?.message?.includes(CONFIRMATION_REQUIRED) ?? false
}

export interface ConfirmationOptions {
  /** Adapts the replayed request, e.g. to carry a token renewed meanwhile. */
  prepareReplay?: (request: Request) => Request | Promise<Request>
}

/**
 * Sensitive actions are refused when the sign-in is not recent. `ask` proves
 * who is there, then the request is sent again: the screens that call these
 * actions have nothing to know about it. After `installSessionRefresh`.
 */
export function installConfirmation(
  client: Pick<typeof defaultClient, 'interceptors'>,
  /** False when the person gives up: the refusal goes back to the caller. */
  ask: () => Promise<boolean>,
  { prepareReplay }: ConfirmationOptions = {},
): void {
  /** Clones taken before the body is consumed. */
  const replayable = new WeakMap<Request, Request>()

  client.interceptors.request.use((request) => {
    replayable.set(request, request.clone())
    return request
  })

  client.interceptors.response.use(async (response, request) => {
    const replay = replayable.get(request)
    replayable.delete(request)
    if (!replay || !(await asksConfirmation(response))) return response
    if (!(await ask())) return response
    // Raw fetch: going through the interceptors again could loop.
    return fetch(prepareReplay ? await prepareReplay(replay) : replay)
  })
}
