import type { FastifyReply } from 'fastify'
import { env } from '#/config/env'
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from './auth.constants'
import type { SessionTokens } from './sessions.service'

const COOKIE_DEFAULTS = {
  httpOnly: true,
  path: '/',
  sameSite: 'lax',
  secure: env.isProduction,
} as const

/** Access token cookie: sent on every API request for the `JwtGuard`. */
const ACCESS_COOKIE = 'token'
/**
 * Refresh token cookie: sent with the pages too, so the web server can renew an
 * expired session while it renders one. `httpOnly`, like the other.
 */
export const REFRESH_COOKIE = 'refresh_token'
/** Where the cookie used to live: left there, the old token would win. */
const OLD_REFRESH_PATH = '/api/auth'

export function setSessionCookies(
  reply: FastifyReply,
  { accessToken, refreshToken }: SessionTokens,
): FastifyReply {
  return reply
    .clearCookie(REFRESH_COOKIE, { path: OLD_REFRESH_PATH })
    .cookie(ACCESS_COOKIE, accessToken, {
      ...COOKIE_DEFAULTS,
      maxAge: ACCESS_TOKEN_TTL_SECONDS,
    })
    .cookie(REFRESH_COOKIE, refreshToken, {
      ...COOKIE_DEFAULTS,
      maxAge: REFRESH_TOKEN_TTL_SECONDS,
    })
}

export function clearSessionCookies(reply: FastifyReply): FastifyReply {
  return reply
    .clearCookie(ACCESS_COOKIE, { path: '/' })
    .clearCookie(REFRESH_COOKIE, { path: '/' })
    .clearCookie(REFRESH_COOKIE, { path: OLD_REFRESH_PATH })
}
