import { createFileRoute } from '@tanstack/react-router'
import { serviceWorker } from '#/lib/pwa/service-worker'

export const Route = createFileRoute('/sw.js')({
  server: {
    handlers: {
      GET: () =>
        new Response(serviceWorker, {
          headers: {
            'content-type': 'text/javascript; charset=utf-8',
            'cache-control': 'no-cache',
          },
        }),
    },
  },
})
