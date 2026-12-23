import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'
import { usersTable } from '#/user/user.schema'

const owner = () =>
  uuid('user_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' })

/**
 * The authenticator app of an account: at most one in use, and one being set up
 * whose first code was not typed yet.
 */
export const totpFactorsTable = pgTable(
  'totp_factors',
  {
    ...coreColumns,
    userId: owner(),
    /** Encrypted (`secret-box.ts`). */
    secret: text('secret').notNull(),
    confirmedAt: timestamp('confirmed_at'),
    /** The last 30-second step whose code was accepted: it never works again. */
    lastUsedStep: bigint('last_used_step', { mode: 'number' }),
  },
  (t) => [
    uniqueIndex('totp_factors_one_confirmed')
      .on(t.userId)
      .where(sql`${t.confirmedAt} is not null`),
    uniqueIndex('totp_factors_one_pending')
      .on(t.userId)
      .where(sql`${t.confirmedAt} is null`),
    check(
      'totp_factors_used_once_confirmed',
      sql`(${t.confirmedAt} is null) = (${t.lastUsedStep} is null)`,
    ),
  ],
)

/** For the day the phone is lost: shown once, each good for one sign-in. */
export const recoveryCodesTable = pgTable(
  'recovery_codes',
  {
    ...coreColumns,
    userId: owner(),
    codeHash: varchar('code_hash', { length: 64 }).notNull(),
    usedAt: timestamp('used_at'),
  },
  (t) => [unique().on(t.userId, t.codeHash)],
)
