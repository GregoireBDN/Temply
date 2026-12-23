import { Injectable, Logger } from '@nestjs/common'
import type { NotificationMessage } from './notification-kinds'
import type { PushDevice } from './notification.schema'
import { PUSH_TIMEOUT_MS, PUSH_TTL_SECONDS, type PushOutcome } from './push'

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'

interface Ticket {
  status: 'ok' | 'error'
  details?: { error?: string }
}

/** To the phones, through Expo, which passes it on to Apple or Google. */
@Injectable()
export class ExpoPushService {
  private readonly logger = new Logger(ExpoPushService.name)

  /** `sent` means Expo took it. Logs the reason only, never the text. */
  async send(
    { address }: PushDevice,
    { title, body, url }: NotificationMessage,
  ): Promise<PushOutcome> {
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify([
          {
            to: address,
            title,
            body,
            data: { url },
            sound: 'default',
            ttl: PUSH_TTL_SECONDS,
          },
        ]),
        signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
      })
      if (!response.ok) return this.failed(String(response.status))
      const { data } = (await response.json()) as { data: Ticket[] }
      const [{ status, details }] = data
      if (status === 'ok') return 'sent'
      if (details?.error === 'DeviceNotRegistered') return 'gone'
      return this.failed(details?.error ?? 'no reason')
    } catch {
      return this.failed('no answer')
    }
  }

  private failed(reason: string): PushOutcome {
    this.logger.warn(`Push refused by Expo: ${reason}`)
    return 'failed'
  }
}
