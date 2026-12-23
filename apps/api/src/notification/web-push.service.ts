import { createECDH, hkdfSync } from 'node:crypto'
import { Inject, Injectable, Logger } from '@nestjs/common'
import { sendNotification } from 'web-push'
import type { PushSubscription, RequestOptions } from 'web-push'
import { env } from '#/config/env'
import type { NotificationMessage } from './notification-kinds'
import type { PushDevice } from './notification.schema'
import { isPushServiceUrl } from './push-services'

/** `gone`: this device will never answer again, forget it. */
export type PushOutcome = 'sent' | 'gone' | 'failed'

/** `sendNotification` of `web-push`; a fake one in the specs. */
export const WEB_PUSH_SEND = Symbol('WEB_PUSH_SEND')
export type WebPushSend = (
  subscription: PushSubscription,
  payload: string,
  options: RequestOptions,
) => Promise<{ statusCode: number }>
export const webPushSend: WebPushSend = sendNotification

const DAY_SECONDS = 24 * 60 * 60
const TIMEOUT_MS = 10_000

/**
 * The key pair that signs the pushes (VAPID), made from `JWT_SECRET` so there
 * is nothing to configure. With a new secret, each browser has to turn its
 * notifications on again.
 */
export function vapidKeys(secret: string) {
  const privateKey = Buffer.from(
    hkdfSync('sha256', secret, '', 'web-push-vapid', 32),
  )
  const pair = createECDH('prime256v1')
  pair.setPrivateKey(privateKey)
  return {
    publicKey: pair.getPublicKey('base64url'),
    privateKey: privateKey.toString('base64url'),
  }
}

/** Whom a push service may contact about these pushes. */
const subject = env.APP_URL.startsWith('https://')
  ? env.APP_URL
  : `mailto:${/<([^>]+)>/.exec(env.EMAIL_FROM)?.[1] ?? env.EMAIL_FROM}`

@Injectable()
export class WebPushService {
  private readonly logger = new Logger(WebPushService.name)
  private readonly keys = vapidKeys(env.JWT_SECRET)
  readonly publicKey = this.keys.publicKey

  constructor(@Inject(WEB_PUSH_SEND) private readonly post: WebPushSend) {}

  /** Logs the status only, never the text or the address. */
  async send(
    { address, p256dh, auth }: PushDevice,
    message: NotificationMessage,
  ): Promise<PushOutcome> {
    if (!p256dh || !auth || !isPushServiceUrl(address)) return 'gone'
    try {
      await this.post(
        { endpoint: address, keys: { p256dh, auth } },
        JSON.stringify(message),
        {
          vapidDetails: { subject, ...this.keys },
          TTL: DAY_SECONDS,
          timeout: TIMEOUT_MS,
        },
      )
      return 'sent'
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) return 'gone'
      this.logger.warn(`Push refused: ${status ?? 'no answer'}`)
      return 'failed'
    }
  }
}
