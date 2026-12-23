import { createECDH } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import type { PushDevice } from './notification.schema'
import { isPushServiceUrl } from './push-services'
import { vapidKeys, webPushSend, WebPushService } from './web-push.service'

const browser = createECDH('prime256v1')
const device = {
  address: 'https://web.push.apple.com/abc',
  p256dh: browser.generateKeys('base64url'),
  auth: Buffer.alloc(16, 7).toString('base64url'),
} as PushDevice
const message = { title: 'Bonjour', url: '/' }

describe('isPushServiceUrl', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://web.push.apple.com/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ])('accepts %s', (url) => expect(isPushServiceUrl(url)).toBe(true))

  it.each([
    'http://fcm.googleapis.com/abc',
    'https://fcm.googleapis.com:8443/abc',
    'https://user@fcm.googleapis.com/abc',
    'https://fcm.googleapis.com.evil.test/abc',
    'https://evilpush.apple.com/abc',
    'https://localhost/abc',
    'https://169.254.169.254/latest',
    'abc',
    42,
  ])('refuses %s', (url) => expect(isPushServiceUrl(url)).toBe(false))
})

describe('WebPushService', () => {
  const answering = (post: () => Promise<{ statusCode: number }>) =>
    new WebPushService(post).send(device, message)
  const refusing = (statusCode?: number) =>
    answering(() => Promise.reject(Object.assign(new Error(), { statusCode })))

  it('tells a device that is gone from one that failed', async () => {
    expect(await answering(async () => ({ statusCode: 201 }))).toBe('sent')
    expect(await refusing(404)).toBe('gone')
    expect(await refusing(410)).toBe('gone')
    expect(await refusing(403)).toBe('failed')
    expect(await refusing()).toBe('failed')
  })

  it('never calls an address outside the push services', async () => {
    const post = vi.fn()
    const address = 'https://localhost/admin'
    const outcome = new WebPushService(post).send(
      { ...device, address },
      message,
    )
    expect(await outcome).toBe('gone')
    expect(post).not.toHaveBeenCalled()
  })

  it('makes the same valid keys from the same secret', () => {
    const { publicKey, privateKey } = vapidKeys('secret')
    expect(vapidKeys('secret')).toEqual({ publicKey, privateKey })
    expect(vapidKeys('other').publicKey).not.toBe(publicKey)
    expect(Buffer.from(publicKey, 'base64url')).toHaveLength(65)
  })

  it('gives the library what it accepts', async () => {
    // Port 9 refuses the connection: everything before it has passed.
    const send = new WebPushService((subscription, payload, options) =>
      webPushSend(
        { ...subscription, endpoint: 'https://127.0.0.1:9/' },
        payload,
        options,
      ).catch((error: { code?: string }) => {
        expect(error.code).toBe('ECONNREFUSED')
        return { statusCode: 201 }
      }),
    )
    expect(await send.send(device, message)).toBe('sent')
  })
})
