import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'
import { usersTable } from '#/user/user.schema'

/** Sign-ins done in a browser, on their way to the mobile app that opened it. */
export const handoffsTable = pgTable('handoffs', {
  ...coreColumns,
  userId: uuid('user_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  codeHash: varchar('code_hash', { length: 64 }).notNull().unique(),
  /** What the app gave the browser: the SHA-256 of a secret it kept. */
  challenge: varchar('challenge', { length: 43 }).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
})
