import { client, installSessionRefresh } from '@temply/api-client'

const baseUrl = import.meta.env['VITE_API_URL'] ?? 'http://localhost:4000'

// Configure the default client used by all generated API services.
// Import this file at the app entry point (router.tsx) before any API call.
client.setConfig({
  baseUrl,
  credentials: 'include',
})

// The refresh token lives in an httpOnly cookie the browser never exposes to JS.
installSessionRefresh(client, {
  renew: async () => {
    const res = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
    return res.ok
  },
})
