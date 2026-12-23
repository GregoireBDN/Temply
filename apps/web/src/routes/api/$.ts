import { createFileRoute } from '@tanstack/react-router'
import { getRequestIP } from '@tanstack/react-start/server'
import { proxyToApi } from '#/lib/api-proxy'
import { serverApiUrl } from '#/lib/server-api'

/** `/api/*` goes to the API, see `lib/api-proxy.ts`. */
export const Route = createFileRoute('/api/$')({
  server: {
    handlers: {
      ANY: ({ request }) =>
        proxyToApi(request, { apiUrl: serverApiUrl(), peer: getRequestIP() }),
    },
  },
})
