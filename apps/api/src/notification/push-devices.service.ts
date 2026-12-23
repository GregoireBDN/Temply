import { Injectable, NotFoundException } from '@nestjs/common'
import { eq, inArray, sql } from 'drizzle-orm'
import { DatabaseService } from '#/database/database.service'
import { refreshTokensTable as tokens } from '#/database/schema'
import { ExpoPushService } from './expo-push.service'
import type { NotificationMessage } from './notification-kinds'
import {
  type PushDevice,
  pushDevicesTable as devices,
} from './notification.schema'
import type { PushOutcome } from './push'
import { WebPushService } from './web-push.service'

type DeviceKeys = Pick<PushDevice, 'address' | 'p256dh' | 'auth'>

/** Of the current user, like every private row. */
@Injectable()
export class PushDevicesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly webPush: WebPushService,
    private readonly expoPush: ExpoPushService,
  ) {}

  /** The devices still signed in; forgets the others. */
  async open(): Promise<PushDevice[]> {
    await this.database.db.delete(devices).where(sql`not exists (
      select 1 from ${tokens}
       where ${tokens.familyId} = ${devices.sessionId}
         and ${tokens.userId} = ${devices.userId}
         and ${tokens.revokedAt} is null
         and ${tokens.expiresAt} > ${new Date().toISOString()}::timestamp
    )`)
    return this.database.db.select().from(devices)
  }

  async find(sessionId: string): Promise<PushDevice | undefined> {
    return (await this.open()).find((device) => device.sessionId === sessionId)
  }

  async save(sessionId: string, keys: DeviceKeys): Promise<void> {
    await this.remove(sessionId)
    await this.database.db.insert(devices).values({ sessionId, ...keys })
  }

  async remove(sessionId: string): Promise<void> {
    await this.database.db
      .delete(devices)
      .where(eq(devices.sessionId, sessionId))
  }

  async forget(ids: string[]): Promise<void> {
    if (ids.length > 0)
      await this.database.db.delete(devices).where(inArray(devices.id, ids))
  }

  /** A browser has keys, a phone has none. */
  private send(
    device: PushDevice,
    message: NotificationMessage,
  ): Promise<PushOutcome> {
    const service = device.p256dh ? this.webPush : this.expoPush
    return service.send(device, message)
  }

  /** Sends to each device; returns the ids of those to forget. */
  async push(to: PushDevice[], message: NotificationMessage) {
    const outcomes = await Promise.all(
      to.map((device) => this.send(device, message)),
    )
    return to.filter((_, i) => outcomes[i] === 'gone').map(({ id }) => id)
  }

  /** « Envoyer un essai »: at once, quiet hours or not. */
  async test(sessionId: string): Promise<boolean> {
    const device = await this.find(sessionId)
    if (!device) throw new NotFoundException('Device not found')
    const outcome = await this.send(device, {
      title: 'Les notifications marchent',
      url: '/notifications',
    })
    if (outcome === 'gone') await this.forget([device.id])
    return outcome === 'sent'
  }
}
