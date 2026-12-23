import {
  bigint,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'
import { usersTable } from '#/user/user.schema'

/**
 * Passkeys (WebAuthn credentials). The public key only checks a signature: a
 * copy of this table signs nobody in.
 */
export const passkeysTable = pgTable(
  'passkeys',
  {
    ...coreColumns,
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    /** Both base64url, as the browser and the library write them. */
    credentialId: varchar('credential_id', { length: 1024 }).notNull().unique(),
    publicKey: text('public_key').notNull(),
    /** Grows at each use on a hardware key; always 0 on a synced passkey. */
    counter: bigint('counter', { mode: 'number' }).notNull().default(0),
    /** The device it was made on, e.g. « Safari · iPhone ». */
    device: varchar('device', { length: 64 }),
    lastUsedAt: timestamp('last_used_at'),
  },
  (t) => [index('passkeys_user_idx').on(t.userId)],
)

/**
 * Questions waiting for a passkey's answer, each good for one answer. Creating
 * a passkey belongs to a user; signing in does not, the passkey says who it is.
 */
export const passkeyChallengesTable = pgTable(
  'passkey_challenges',
  {
    ...coreColumns,
    challenge: varchar('challenge', { length: 255 }).notNull().unique(),
    userId: uuid('user_id').references(() => usersTable.id, {
      onDelete: 'cascade',
    }),
    expiresAt: timestamp('expires_at').notNull(),
  },
  (t) => [index('passkey_challenges_expires_idx').on(t.expiresAt)],
)

export type Passkey = typeof passkeysTable.$inferSelect
