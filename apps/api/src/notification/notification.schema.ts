import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'
import { ownerColumn, ownerPolicy } from '#/database/schema/owner'
import type { NotificationKind } from './notification-kinds'

const kindColumn = () =>
  varchar('kind', { length: 40 }).$type<NotificationKind>().notNull()

/** The user's choice for one kind; no row means its defaults. */
export const notificationSettingsTable = pgTable(
  'notification_settings',
  {
    ...coreColumns,
    userId: ownerColumn(),
    kind: kindColumn(),
    push: boolean('push').notNull(),
    email: boolean('email').notNull(),
  },
  (t) => [
    ownerPolicy('notification_settings'),
    unique('notification_settings_kind_unique').on(t.userId, t.kind),
    check(
      'notification_settings_security_email',
      sql`${t.kind} <> 'account_security' or ${t.email}`,
    ),
  ],
)

/** The user's quiet hours; no row means the defaults (`quiet-hours.rules.ts`). */
export const quietHoursTable = pgTable(
  'quiet_hours',
  {
    ...coreColumns,
    userId: ownerColumn(),
    enabled: boolean('enabled').notNull(),
    /** Minutes after midnight in `timeZone`. */
    startMinute: smallint('start_minute').notNull(),
    endMinute: smallint('end_minute').notNull(),
    timeZone: varchar('time_zone', { length: 64 }).notNull(),
  },
  (t) => [
    ownerPolicy('quiet_hours'),
    unique('quiet_hours_user_unique').on(t.userId),
    check(
      'quiet_hours_minutes',
      sql`${t.startMinute} between 0 and 1439 and ${t.endMinute} between 0 and 1439 and ${t.startMinute} <> ${t.endMinute}`,
    ),
  ],
)

/**
 * Where to push for one session: a browser, or a phone with the app. It stops
 * with its session, however that ends (sign-out, new password, expiry). An
 * address belongs to the last session that gave it: the trigger
 * `push_devices_take_address` removes the older row, whoever owned it.
 */
export const pushDevicesTable = pgTable(
  'push_devices',
  {
    ...coreColumns,
    userId: ownerColumn(),
    sessionId: uuid('session_id').notNull().unique(),
    /** The URL a browser gave, or the Expo token of a phone. */
    address: text('address').notNull().unique(),
    /** The browser's keys, which encrypt the message; none for a phone. */
    p256dh: varchar('p256dh', { length: 200 }),
    auth: varchar('auth', { length: 64 }),
  },
  (t) => [
    ownerPolicy('push_devices'),
    index('push_devices_user_idx').on(t.userId),
    check(
      'push_devices_address',
      sql`char_length(${t.address}) <= 2048 and case when ${t.p256dh} is null then ${t.address} like 'ExponentPushToken[%]' else ${t.address} like 'https://%' end`,
    ),
    check(
      'push_devices_keys',
      sql`(${t.p256dh} is null) = (${t.auth} is null)`,
    ),
  ],
)

/** What waits to be sent. A row is deleted before it goes, so never twice. */
export const notificationQueueTable = pgTable(
  'notification_queue',
  {
    ...coreColumns,
    userId: ownerColumn(),
    kind: kindColumn(),
    title: varchar('title', { length: 80 }).notNull(),
    body: varchar('body', { length: 200 }),
    url: varchar('url', { length: 200 }).notNull(),
    deliverAfter: timestamp('deliver_after', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    ownerPolicy('notification_queue'),
    index('notification_queue_user_idx').on(t.userId),
    index('notification_queue_due_idx').on(t.deliverAfter),
    check('notification_queue_title_not_empty', sql`${t.title} <> ''`),
    // A path of the app, never another site.
    check('notification_queue_url_path', sql`${t.url} ~ '^/([^/\\\\]|$)'`),
  ],
)

export type PushDevice = typeof pushDevicesTable.$inferSelect
export type QueuedNotification = typeof notificationQueueTable.$inferSelect
