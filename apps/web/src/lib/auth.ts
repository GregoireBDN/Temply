import { createServerFn } from '@tanstack/react-start'
import { createClient, authControllerMe } from '@temply/api-client'
import { withServerCookies } from '#/lib/server-api'
import type { UserDto } from '@temply/api-client'

export const getMe = createServerFn().handler(
  async (): Promise<UserDto | null> => {
    const apiClient = createClient({
      baseUrl: process.env['VITE_API_URL'] ?? 'http://localhost:4000',
    })
    const res = await authControllerMe({
      client: apiClient,
      throwOnError: false,
      ...withServerCookies(),
    })
    if (res.error || !res.data) return null
    return res.data
  },
)
