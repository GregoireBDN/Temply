import { describe, expect, it, vi } from 'vitest'
import { serviceWorker } from './service-worker'

type Listener = (event: object) => void

/** Runs `/sw.js` as a browser would, and hands back its `fetch` listener. */
function start(fetch: () => Promise<Response>) {
  const listeners = new Map<string, Listener>()
  const scope = {
    addEventListener: (name: string, listener: Listener) =>
      listeners.set(name, listener),
  }
  new Function('self', 'fetch', serviceWorker)(scope, fetch)
  return (url: string, mode: string) => {
    const respondWith = vi.fn<(answer: Promise<Response>) => void>()
    listeners.get('fetch')?.({
      request: { url: `https://app.test${url}`, mode },
      respondWith,
    })
    return respondWith.mock.calls.at(0)?.[0]
  }
}

/** Runs `/sw.js`, and hands back a way to send it an event and wait for it. */
function listen(scope: object) {
  const listeners = new Map<string, Listener>()
  const addEventListener = (name: string, listener: Listener) =>
    listeners.set(name, listener)
  new Function('self', serviceWorker)({ ...scope, addEventListener })
  return async (name: string, event: object) => {
    let work: unknown
    const waitUntil = (promise: unknown) => (work = promise)
    listeners.get(name)?.({ ...event, waitUntil })
    await work
  }
}

const offline = () => Promise.reject(new TypeError('Failed to fetch'))

describe('/sw.js', () => {
  it('shows the offline page when a page load fails', async () => {
    const answer = await start(offline)('/profile', 'navigate')
    expect(await answer?.text()).toContain('<h1>Hors ligne</h1>')
  })

  it("gives the server's page as it is", async () => {
    const page = new Response('from the server')
    const answer = start(() => Promise.resolve(page))('/profile', 'navigate')
    expect(await answer).toBe(page)
  })

  it.each([
    ['/api/auth/me', 'cors'],
    ['/api/auth/google', 'navigate'],
    ['/assets/main.js', 'no-cors'],
  ])('leaves %s to the browser (%s)', (url, mode) => {
    expect(start(offline)(url, mode)).toBeUndefined()
  })

  it('shows a push, and opens its page in the app already open', async () => {
    const showNotification = vi.fn()
    const app = { focus: vi.fn(), navigate: vi.fn() }
    const clients = {
      matchAll: vi.fn().mockResolvedValue([app]),
      openWindow: vi.fn(),
    }
    const emit = listen({ registration: { showNotification }, clients })
    const message = { title: 'Bonjour', body: 'Un essai', url: '/profile' }
    await emit('push', { data: { json: () => message } })
    await emit('push', { data: null })
    const [[title, options], [fallback]] = showNotification.mock.calls
    expect([title, options.body]).toEqual(['Bonjour', 'Un essai'])
    expect(fallback).toBe('Notification')

    const notification = { data: options.data, close: vi.fn() }
    await emit('notificationclick', { notification })
    expect(app.navigate).toHaveBeenCalledWith('/profile')
    clients.matchAll.mockResolvedValue([])
    await emit('notificationclick', { notification })
    expect(clients.openWindow).toHaveBeenCalledWith('/profile')
  })

  it('stores nothing on the device', () => {
    expect(serviceWorker).not.toMatch(/caches|indexedDB/)
  })
})
