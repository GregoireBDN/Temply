import { getTableColumns } from 'drizzle-orm'
import { pgEnum, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'

export const themeEnum = pgEnum('theme', ['light', 'dark', 'auto'])

export const usersTable = pgTable('users', {
  ...coreColumns,
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }),
  theme: themeEnum('theme').notNull().default('auto'),
  emailVerifiedAt: timestamp('email_verified_at'),
})

const { passwordHash: _passwordHash, ...publicColumns } =
  getTableColumns(usersTable)

/** Every column an API response may carry: the password hash never leaves the server. */
export const publicUserColumns = publicColumns

export type InsertUser = typeof usersTable.$inferInsert
export type SelectUser = typeof usersTable.$inferSelect
export type PublicUser = Omit<SelectUser, 'passwordHash'>
