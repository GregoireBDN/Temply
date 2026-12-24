import { createServerFn } from '@tanstack/react-start'
import type { DemoStatusDto } from '@temply/api-client'
import { serverApiUrl } from '#/lib/server-api'

/** Whether this server offers the demo account: the staging and the previews. */
export const getDemoAvailable = createServerFn().handler(
  async (): Promise<boolean> => {
    const res = await fetch(`${serverApiUrl()}/api/auth/demo`)
    if (!res.ok) return false
    return ((await res.json()) as DemoStatusDto).available
  },
)
