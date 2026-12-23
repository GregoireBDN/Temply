import { client, installSessionRefresh } from '@temply/api-client'

// Configure the default client used by all generated API services.
// Import this file at the app entry point (router.tsx) before any API call.
// Relative: the web server forwards `/api` to the API (`lib/api-proxy.ts`).
client.setConfig({ baseUrl: '' })

// The refresh token lives in an httpOnly cookie the browser never exposes to JS.
installSessionRefresh(client, {
  renew: async () => {
    const res = await fetch('/api/auth/refresh', { method: 'POST' })
    return res.ok
  },
})
