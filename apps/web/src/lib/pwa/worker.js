/* global self, fetch, Response, OFFLINE_PAGE */
// The service worker, served as `/sw.js` with OFFLINE_PAGE above it.
//
// It stores nothing: it opens no cache, so nothing of the user can stay on the
// device. Its only work is to answer a page load that failed with the offline
// page, which it carries. Every other request, the API's first, goes to the
// network without passing through it.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return
  if (new URL(event.request.url).pathname.startsWith('/api/')) return
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(OFFLINE_PAGE, {
          status: 503,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
    ),
  )
})
