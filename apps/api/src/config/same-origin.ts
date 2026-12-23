import type { IncomingHttpHeaders } from 'node:http'
import type { FastifyInstance } from 'fastify'
import type { ErrorResponse } from '#/common/filters/all-exceptions.filter'
import { env } from './env'

/**
 * Same-site request forgery on `/api` writes.
 *
 * `SameSite=Lax` keeps the session cookies off cross-site requests but not off
 * **same-site** ones: a page on a sibling subdomain can submit a form with the
 * user's cookies. Browsers say where a request comes from, so an unsafe request
 * from another origin is refused:
 *
 * - `Origin` equal to the web app's origin (`APP_URL`) passes;
 * - otherwise `Sec-Fetch-Site` decides: only `same-origin` and `none` pass;
 * - without `Sec-Fetch-Site` (older browsers), a foreign `Origin` is refused;
 * - without either header the request does not come from a page (SSR, scripts,
 *   native apps): it passes.
 *
 * Safe methods never change anything and are not checked.
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const SAME_ORIGIN_FETCH_SITES = new Set(['same-origin', 'none'])

/** Apple posts its sign-in answer from its own origin; the OAuth `state` guards it. */
const CROSS_ORIGIN_PATHS = new Set(['/api/auth/apple/callback'])

export const CROSS_ORIGIN_MESSAGE = 'Cross-origin request refused'

function header(
  headers: IncomingHttpHeaders,
  name: string,
): string | undefined {
  const value = headers[name]
  return Array.isArray(value) ? value[0] : value
}

export function isCrossOriginWrite(
  request: { method: string; url: string; headers: IncomingHttpHeaders },
  appOrigin: string,
): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) return false
  if (CROSS_ORIGIN_PATHS.has(request.url.split('?')[0])) return false

  const origin = header(request.headers, 'origin')
  if (origin === appOrigin) return false

  const fetchSite = header(request.headers, 'sec-fetch-site')
  if (fetchSite !== undefined) {
    return !SAME_ORIGIN_FETCH_SITES.has(fetchSite.toLowerCase())
  }
  return origin !== undefined
}

/** Refuses cross-origin writes with 403, before the body is read or a guard runs. */
export function registerSameOriginCheck(fastify: FastifyInstance): void {
  const appOrigin = new URL(env.APP_URL).origin
  fastify.addHook('onRequest', (request, reply, done) => {
    if (!isCrossOriginWrite(request, appOrigin)) return done()
    const body: ErrorResponse = {
      statusCode: 403,
      error: 'Forbidden',
      message: [CROSS_ORIGIN_MESSAGE],
      requestId: String(request.id),
      timestamp: new Date().toISOString(),
      path: request.url,
    }
    void reply.code(403).send(body)
  })
}
