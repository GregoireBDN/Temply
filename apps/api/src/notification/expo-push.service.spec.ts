import { afterEach, expect, it, vi } from 'vitest'
import { ExpoPushService } from './expo-push.service'
import type { PushDevice } from './notification.schema'

const TOKEN = 'ExponentPushToken[abc]'
const post = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', post)
afterEach(() => post.mockReset())

const send = () =>
  new ExpoPushService().send({ address: TOKEN } as PushDevice, {
    title: 'Bonjour',
    url: '/profile',
  })

it('gives Expo the message and the page it opens', async () => {
  post.mockResolvedValue(Response.json({ data: [{ status: 'ok', id: '1' }] }))
  expect(await send()).toBe('sent')
  expect(JSON.parse(String(post.mock.calls[0][1]?.body))).toMatchObject([
    { to: TOKEN, title: 'Bonjour', data: { url: '/profile' } },
  ])
})

it('tells a phone that is gone from a push that failed', async () => {
  const refused = (error: string) =>
    Response.json({ data: [{ status: 'error', details: { error } }] })
  post.mockResolvedValueOnce(refused('DeviceNotRegistered'))
  expect(await send()).toBe('gone')
  post.mockResolvedValueOnce(refused('InvalidCredentials'))
  expect(await send()).toBe('failed')
  post.mockResolvedValueOnce(new Response('', { status: 500 }))
  expect(await send()).toBe('failed')
  post.mockRejectedValueOnce(new Error('offline'))
  expect(await send()).toBe('failed')
})
