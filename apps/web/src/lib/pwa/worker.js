/* global self, fetch, Response, OFFLINE_PAGE */
// The service worker, served as `/sw.js` with OFFLINE_PAGE above it.
//
// It stores nothing: it opens no cache, so nothing of the user can stay on the
// device. It answers a page load that failed with the offline page, which it
// carries, and shows the notifications. Every other request, the API's first,
// goes to the network without passing through it.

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

// `{ title, body, url }`, sent by apps/api/src/notification. One is always
// shown: iOS stops the notifications of an app that receives one in silence.
self.addEventListener('push', (event) => {
  const { title, body, url } = event.data?.json() ?? {}
  event.waitUntil(
    self.registration.showNotification(title ?? 'Notification', {
      body,
      icon: '/icons/icon-192.png',
      data: { url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(open(event.notification.data?.url ?? '/'))
})

/** Opens the page in the app when it is already there. */
async function open(url) {
  const [app] = await self.clients.matchAll({ type: 'window' })
  if (!app) return self.clients.openWindow(url)
  await app.focus()
  return app.navigate(url)
}
