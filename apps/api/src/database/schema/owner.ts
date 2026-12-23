import { sql } from 'drizzle-orm'
import { pgPolicy, uuid } from 'drizzle-orm/pg-core'
import { usersTable } from '#/user/user.schema'

/**
 * The owner of a private row. The database fills it in with the user of the
 * request (`app_user_id()`); without one, `NOT NULL` refuses the row. Deleting
 * the user deletes every row they own.
 */
export const ownerColumn = () =>
  uuid('user_id')
    .notNull()
    .default(sql`app_user_id()`)
    .references(() => usersTable.id, { onDelete: 'cascade' })

/** Shows and accepts only the rows of the request's user. */
export const ownerPolicy = (table: string) => {
  const isOwner = sql`user_id = (select app_user_id())`
  return pgPolicy(`${table}_owner`, { using: isOwner, withCheck: isOwner })
}
