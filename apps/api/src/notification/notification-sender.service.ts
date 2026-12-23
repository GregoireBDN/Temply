import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common'
import { asc, eq, lte, sql } from 'drizzle-orm'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import { usersTable } from '#/database/schema'
import { EmailService } from '#/email'
import type { KindSettingDto } from './notification.dto'
import {
  notificationQueueTable as queue,
  type PushDevice,
  type QueuedNotification,
} from './notification.schema'
import { NotificationService } from './notification.service'
import { PushDevicesService } from './push-devices.service'
import { deliveryTime } from './quiet-hours.rules'

const EVERY_MS = 10_000

interface Batch {
  notifications: QueuedNotification[]
  kinds: KindSettingDto[]
  devices: PushDevice[]
  /** None until the user has confirmed it: it may be someone else's. */
  email: string | undefined
}

/**
 * Sends what waits in the queue. The user's choices and quiet hours are read
 * here, at the last moment, so nothing leaves against them, even when they
 * changed while it waited. Several servers can run it side by side.
 */
@Injectable()
export class NotificationSender implements OnModuleDestroy {
  private readonly logger = new Logger(NotificationSender.name)
  private timer: NodeJS.Timeout | undefined

  constructor(
    private readonly database: DatabaseService,
    private readonly notifications: NotificationService,
    private readonly devices: PushDevicesService,
    private readonly email: EmailService,
  ) {}

  /** Called by `main.ts` only: a spec or a script never sends by surprise. */
  start(): void {
    this.timer = setTimeout(async () => {
      await this.run().catch((error: unknown) => this.log(error))
      if (this.timer) this.start()
    }, EVERY_MS)
  }

  onModuleDestroy(): void {
    clearTimeout(this.timer)
    this.timer = undefined
  }

  async run(now: Date = new Date()): Promise<void> {
    const owners = await this.database.db.execute<{ id: string }>(
      sql`select id from notification_due_owners(${now.toISOString()}::timestamptz) as id`,
    )
    await Promise.all(
      owners.map(({ id }) =>
        this.sendTo(id, now).catch((error: unknown) => this.log(error)),
      ),
    )
  }

  /** The network is called between two transactions, never inside one. */
  private async sendTo(userId: string, now: Date): Promise<void> {
    const batch = await this.database.asOwner(userId, () => this.take(now))
    if (!batch) return
    const gone: string[] = []
    for (const notification of batch.notifications)
      gone.push(...(await this.send(notification, batch)))
    if (gone.length > 0)
      await this.database.asOwner(userId, () => this.devices.forget(gone))
  }

  /** Removes what is due from the queue, or puts it off in the quiet hours. */
  private async take(now: Date): Promise<Batch | null> {
    const { db } = this.database
    const due = lte(queue.deliverAfter, now)
    const at = deliveryTime(now, await this.notifications.quietHours())
    if (at > now) {
      await db.update(queue).set({ deliverAfter: at }).where(due)
      return null
    }
    const taken = db.$with('taken').as(db.delete(queue).where(due).returning())
    const notifications = await db
      .with(taken)
      .select()
      .from(taken)
      .orderBy(asc(taken.createdAt))
    const [user] = await db
      .select({
        email: usersTable.email,
        emailVerifiedAt: usersTable.emailVerifiedAt,
      })
      .from(usersTable)
      .where(eq(usersTable.id, sql`app_user_id()`))
    return {
      notifications,
      kinds: await this.notifications.kinds(),
      devices: await this.devices.open(),
      email: user?.emailVerifiedAt ? user.email : undefined,
    }
  }

  /** Returns the devices to forget. A failed send is not tried again. */
  private async send(
    { kind, title, body, url }: QueuedNotification,
    { kinds, devices, email }: Batch,
  ): Promise<string[]> {
    const choice = kinds.find((setting) => setting.kind === kind)
    const message = { title, body: body ?? undefined, url }
    if (choice?.email && email)
      await this.email
        .sendNotification(email, {
          title,
          body: message.body,
          url: `${env.APP_URL}${url}`,
        })
        .catch((error: unknown) => this.log(error))
    return choice?.push ? this.devices.push(devices, message) : []
  }

  /** The class of the error only: its text may quote the notification. */
  private log(error: unknown): void {
    const name = error instanceof Error ? error.name : 'unknown error'
    this.logger.warn(`Notification not sent: ${name}`)
  }
}
