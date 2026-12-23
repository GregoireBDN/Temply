import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { CODE_MAX_ATTEMPTS } from '#/auth/auth.constants'
import { coreColumns } from '#/database/schema/core.schema'
import { usersTable } from '#/user/user.schema'

export const oauthAccountsTable = pgTable(
  'oauth_accounts',
  {
    ...coreColumns,
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 32 }).notNull(),
    providerId: varchar('provider_id', { length: 255 }).notNull(),
  },
  (t) => [unique().on(t.provider, t.providerId)],
)

/**
 * One email sent to an account. It carries a link (`tokenHash`) and a short code
 * to type in the app (`codeHash`): using one uses up the other. Neither is ever
 * stored in clear, and `codeAttempts` counts every try of the code.
 */
const emailTokenColumns = () => ({
  ...coreColumns,
  userId: uuid('user_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  /** Empty for an email sent before the codes existed: only its link works. */
  codeHash: varchar('code_hash', { length: 64 }),
  codeExpiresAt: timestamp('code_expires_at'),
  codeAttempts: integer('code_attempts').notNull().default(0),
})

const attemptsRange = sql.raw(`between 0 and ${CODE_MAX_ATTEMPTS}`)

export const passwordResetTokensTable = pgTable(
  'password_reset_tokens',
  emailTokenColumns(),
  (t) => [
    index('password_reset_tokens_user_idx').on(t.userId, t.createdAt),
    check(
      'password_reset_tokens_attempts',
      sql`${t.codeAttempts} ${attemptsRange}`,
    ),
    check(
      'password_reset_tokens_code_expires',
      sql`(${t.codeHash} is null) = (${t.codeExpiresAt} is null)`,
    ),
  ],
)

export const emailVerificationTokensTable = pgTable(
  'email_verification_tokens',
  emailTokenColumns(),
  (t) => [
    index('email_verification_tokens_user_idx').on(t.userId, t.createdAt),
    check(
      'email_verification_tokens_attempts',
      sql`${t.codeAttempts} ${attemptsRange}`,
    ),
    check(
      'email_verification_tokens_code_expires',
      sql`(${t.codeHash} is null) = (${t.codeExpiresAt} is null)`,
    ),
  ],
)

/** The code sent by email to confirm it is still you (`confirm/`). */
export const confirmationTokensTable = pgTable(
  'confirmation_tokens',
  emailTokenColumns(),
  (t) => [
    index('confirmation_tokens_user_idx').on(t.userId, t.createdAt),
    check(
      'confirmation_tokens_attempts',
      sql`${t.codeAttempts} ${attemptsRange}`,
    ),
    check(
      'confirmation_tokens_code_expires',
      sql`(${t.codeHash} is null) = (${t.codeExpiresAt} is null)`,
    ),
  ],
)

/** Guesses against one account, all addresses together (`AttemptsService`). */
export const attemptsTable = pgTable(
  'attempts',
  {
    ...coreColumns,
    key: varchar('key', { length: 64 }).notNull().unique(),
    count: integer('count').notNull().default(0),
    lastAt: timestamp('last_at').notNull(),
  },
  (t) => [index('attempts_last_at_idx').on(t.lastAt)],
)

/**
 * Why a refresh token stopped working: renewed, dropped because its twin was
 * kept, presented twice (theft), or its session was ended.
 */
export type RevokedReason = 'rotated' | 'superseded' | 'reuse' | 'ended'

/**
 * Rotating refresh tokens. Each row is one refresh token in a session:
 * - only the SHA-256 `tokenHash` is stored, never the token itself
 * - `familyId` groups every token descending from a single login. Each refresh
 *   rotates the token (old one revoked, new one issued in the same family).
 * - presenting an already-revoked token is treated as theft: the whole family
 *   is revoked (reuse detection), except for a lost answer (`SessionsService`).
 * - `revokedAt` supports both rotation and explicit logout revocation.
 */
export const refreshTokensTable = pgTable(
  'refresh_tokens',
  {
    ...coreColumns,
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').notNull(),
    tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    revokedAt: timestamp('revoked_at'),
    /** Empty for a token revoked before the reasons existed. */
    revokedReason: varchar('revoked_reason', {
      length: 16,
    }).$type<RevokedReason>(),
    /** The token this one renews; empty for a sign-in. */
    parentId: uuid('parent_id'),
    /** When the session last proved who it is: sign-in, or `auth/confirm`. */
    confirmedAt: timestamp('confirmed_at').notNull().defaultNow(),
    /** Coarse name of the device, never the raw User-Agent. */
    device: varchar('device', { length: 64 }),
  },
  (t) => [
    index('refresh_tokens_user_idx').on(t.userId),
    index('refresh_tokens_family_idx').on(t.familyId),
    index('refresh_tokens_parent_idx').on(t.parentId),
    check(
      'refresh_tokens_revoked_reason',
      sql`${t.revokedReason} in ('rotated', 'superseded', 'reuse', 'ended') and ${t.revokedAt} is not null or ${t.revokedReason} is null`,
    ),
  ],
)

export type OAuthAccount = typeof oauthAccountsTable.$inferSelect
export type InsertOAuthAccount = typeof oauthAccountsTable.$inferInsert
export type PasswordResetToken = typeof passwordResetTokensTable.$inferSelect
export type EmailVerificationToken =
  typeof emailVerificationTokensTable.$inferSelect
export type RefreshToken = typeof refreshTokensTable.$inferSelect
