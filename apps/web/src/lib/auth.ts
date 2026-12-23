import { createServerFn } from '@tanstack/react-start'
import {
  getRequestHeader,
  getRequestIP,
  setResponseHeader,
} from '@tanstack/react-start/server'
import type { UserDto } from '@temply/api-client'
import { serverApiUrl } from '#/lib/server-api'
import { resolveSession } from '#/lib/server-session'

/** The signed-in user, renewing the session when needed; `null` when signed out. */
export const getMe = createServerFn().handler(
  async (): Promise<UserDto | null> => {
    const cookie = getRequestHeader('cookie')
    if (!cookie) return null
    const forwardedFor = [getRequestHeader('x-forwarded-for'), getRequestIP()]
    const { user, setCookies } = await resolveSession(serverApiUrl(), {
      cookie,
      'x-forwarded-for': forwardedFor.filter(Boolean).join(', '),
    })
    if (setCookies.length > 0) setResponseHeader('set-cookie', setCookies)
    return user
  },
)
