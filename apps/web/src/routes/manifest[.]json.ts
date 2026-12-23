import { createFileRoute } from '@tanstack/react-router'
import { manifest } from '#/lib/pwa/manifest'

export const Route = createFileRoute('/manifest.json')({
  server: {
    handlers: {
      GET: () =>
        Response.json(manifest, {
          headers: { 'content-type': 'application/manifest+json' },
        }),
    },
  },
})
