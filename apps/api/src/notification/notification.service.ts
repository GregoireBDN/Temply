import { BadRequestException, Injectable } from '@nestjs/common'
import { DatabaseService } from '#/database/database.service'
import type {
  KindChoiceDto,
  KindSettingDto,
  QuietHoursDto,
} from './notification.dto'
import {
  isEmailLocked,
  KIND_NAMES,
  NOTIFICATION_KINDS,
  type NotificationKind,
  type NotificationMessage,
} from './notification-kinds'
import {
  notificationQueueTable,
  notificationSettingsTable,
  quietHoursTable,
} from './notification.schema'
import { DEFAULT_QUIET_HOURS } from './quiet-hours.rules'

/** The current user's notifications: the one way to send, and their choices. */
@Injectable()
export class NotificationService {
  constructor(private readonly database: DatabaseService) {}

  /**
   * Queues a notification for the current user, in their transaction: if it is
   * undone, nothing goes. `NotificationSender` then applies their choices and
   * their quiet hours. A job calls it inside `DatabaseService.asOwner`.
   */
  async notify(
    kind: NotificationKind,
    message: NotificationMessage,
  ): Promise<void> {
    await this.database.db
      .insert(notificationQueueTable)
      .values({ kind, ...message })
  }

  async kinds(): Promise<KindSettingDto[]> {
    const rows = await this.database.db
      .select({
        kind: notificationSettingsTable.kind,
        push: notificationSettingsTable.push,
        email: notificationSettingsTable.email,
      })
      .from(notificationSettingsTable)
    const chosen = new Map(rows.map((row) => [row.kind, row]))
    return KIND_NAMES.map((kind) => {
      const { label, ...defaults } = NOTIFICATION_KINDS[kind]
      const { push, email } = chosen.get(kind) ?? defaults
      return { kind, label, push, email, emailLocked: isEmailLocked(kind) }
    })
  }

  async chooseKind(
    kind: NotificationKind,
    { push, email }: KindChoiceDto,
  ): Promise<void> {
    if (!email && isEmailLocked(kind))
      throw new BadRequestException('This email cannot be turned off')
    await this.database.db
      .insert(notificationSettingsTable)
      .values({ kind, push, email })
      .onConflictDoUpdate({
        target: [
          notificationSettingsTable.userId,
          notificationSettingsTable.kind,
        ],
        set: { push, email, updatedAt: new Date() },
      })
  }

  async quietHours(): Promise<QuietHoursDto> {
    const [row] = await this.database.db
      .select({
        enabled: quietHoursTable.enabled,
        startMinute: quietHoursTable.startMinute,
        endMinute: quietHoursTable.endMinute,
        timeZone: quietHoursTable.timeZone,
      })
      .from(quietHoursTable)
    return row ?? DEFAULT_QUIET_HOURS
  }

  async chooseQuietHours(quiet: QuietHoursDto): Promise<void> {
    const { enabled, startMinute, endMinute, timeZone } = quiet
    if (startMinute === endMinute)
      throw new BadRequestException('The quiet hours need a start and an end')
    const values = { enabled, startMinute, endMinute, timeZone }
    await this.database.db
      .insert(quietHoursTable)
      .values(values)
      .onConflictDoUpdate({
        target: quietHoursTable.userId,
        set: { ...values, updatedAt: new Date() },
      })
    // What waits is looked at again, with the new hours.
    await this.database.db
      .update(notificationQueueTable)
      .set({ deliverAfter: new Date() })
  }
}
