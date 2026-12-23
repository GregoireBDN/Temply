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
 * Refresh token cookie: scoped to /api/auth so it only travels to the refresh
 * and logout endpoints, never to ordinary API routes.
 */
export const REFRESH_COOKIE = 'refresh_token'
const REFRESH_COOKIE_PATH = '/api/auth'

export function setSessionCookies(
  reply: FastifyReply,
  { accessToken, refreshToken }: SessionTokens,
): FastifyReply {
  return reply
    .cookie(ACCESS_COOKIE, accessToken, {
      ...COOKIE_DEFAULTS,
      maxAge: ACCESS_TOKEN_TTL_SECONDS,
    })
    .cookie(REFRESH_COOKIE, refreshToken, {
      ...COOKIE_DEFAULTS,
      path: REFRESH_COOKIE_PATH,
      maxAge: REFRESH_TOKEN_TTL_SECONDS,
    })
}

export function clearSessionCookies(reply: FastifyReply): FastifyReply {
  return reply
    .clearCookie(ACCESS_COOKIE, { path: '/' })
    .clearCookie(REFRESH_COOKIE, { path: REFRESH_COOKIE_PATH })
}
